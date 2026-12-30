import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import User from '../models/User.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { assertEmailConfigured, hasAnySmtpConfiguration, sendOtpEmail, sendPasswordResetEmail } from '../utils/email.js'
import { createOtp, hashOtp, hashResetToken, verifyOtp } from '../utils/otp.js'
import { clearSessionCookie, setSessionCookie } from '../utils/session.js'
import { isEmail, isPassword, normalizeEmail } from '../utils/validation.js'

const OTP_TTL_MS = 10 * 60 * 1000
const RESET_TTL_MS = 15 * 60 * 1000
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, isVerified: user.isVerified }
}

export const signup = asyncHandler(async (request, response) => {
  const name = typeof request.body.name === 'string' ? request.body.name.trim() : ''
  const email = normalizeEmail(request.body.email)
  const { password } = request.body
  if (name.length < 2 || name.length > 80 || !isEmail(email) || !isPassword(password)) {
    throw new ApiError(400, 'Enter a valid name, email, and password of at least 8 characters.')
  }
  const skipVerification = process.env.NODE_ENV === 'development' && !hasAnySmtpConfiguration()
  if (!skipVerification) assertEmailConfigured()

  let user = await User.findOne({ email }).select('+otpHash +otpExpiresAt')
  if (user?.isVerified) throw new ApiError(409, 'An account with this email already exists.')
  if (!user) {
    user = new User({
      name,
      email,
      password: await bcrypt.hash(password, 12),
    })
  }
  if (skipVerification) {
    user.isVerified = true
    user.otpHash = undefined
    user.otpExpiresAt = undefined
    await user.save()
    response.status(201).json({
      message: 'Account created. You can sign in now.',
      requiresEmailVerification: false,
    })
    return
  }

  const otp = createOtp()
  user.otpHash = hashOtp(otp)
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS)
  await user.save()
  await sendOtpEmail(email, otp)
  response.status(201).json({
    message: 'Verification code sent to your email.',
    requiresEmailVerification: true,
  })
})

export const verifyEmail = asyncHandler(async (request, response) => {
  const email = normalizeEmail(request.body.email)
  const otp = typeof request.body.otp === 'string' ? request.body.otp.trim() : ''
  if (!isEmail(email) || !/^\d{6}$/.test(otp)) {
    throw new ApiError(400, 'Enter a valid email and 6-digit verification code.')
  }
  const user = await User.findOne({ email }).select('+otpHash +otpExpiresAt')
  if (!user || user.isVerified || !user.otpHash || !user.otpExpiresAt || user.otpExpiresAt <= new Date()) {
    throw new ApiError(400, 'The verification code is invalid or expired.')
  }
  if (!verifyOtp(otp, user.otpHash)) throw new ApiError(400, 'The verification code is invalid or expired.')
  user.isVerified = true
  user.otpHash = undefined
  user.otpExpiresAt = undefined
  await user.save()
  response.json({ message: 'Email verified. You can now sign in.' })
})

export const resendOtp = asyncHandler(async (request, response) => {
  const email = normalizeEmail(request.body.email)
  if (!isEmail(email)) throw new ApiError(400, 'Enter a valid email address.')
  assertEmailConfigured()

  const user = await User.findOne({ email }).select('+otpHash +otpExpiresAt')
  if (!user || user.isVerified) {
    response.json({ message: 'If an unverified account exists, a new code has been sent.' })
    return
  }
  const otp = createOtp()
  user.otpHash = hashOtp(otp)
  user.otpExpiresAt = new Date(Date.now() + OTP_TTL_MS)
  await user.save()
  await sendOtpEmail(email, otp)
  response.json({ message: 'If an unverified account exists, a new code has been sent.' })
})

export const login = asyncHandler(async (request, response) => {
  const email = normalizeEmail(request.body.email)
  const { password } = request.body
  if (!isEmail(email) || typeof password !== 'string') {
    throw new ApiError(400, 'Enter a valid email address and password.')
  }
  const user = await User.findOne({ email }).select('+password +tokenVersion')
  if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, 'Email or password is incorrect.')
  }
  if (!user.isVerified) throw new ApiError(403, 'Verify your email before signing in.')
  setSessionCookie(response, user)
  response.json({ user: publicUser(user) })
})

export const logout = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id).select('+tokenVersion')
  if (user) {
    user.tokenVersion += 1
    await user.save()
  }
  clearSessionCookie(response)
  response.json({ message: 'Signed out successfully.' })
})

export const forgotPassword = asyncHandler(async (request, response) => {
  const email = normalizeEmail(request.body.email)
  if (!isEmail(email)) throw new ApiError(400, 'Enter a valid email address.')
  assertEmailConfigured()

  const user = await User.findOne({ email, isVerified: true }).select('+resetTokenHash +resetTokenExpiresAt')
  if (user) {
    const token = randomBytes(32).toString('hex')
    user.resetTokenHash = hashResetToken(token)
    user.resetTokenExpiresAt = new Date(Date.now() + RESET_TTL_MS)
    await user.save()
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
    const url = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`
    await sendPasswordResetEmail(email, url)
  }
  response.json({ message: 'If a verified account exists, password reset instructions have been sent.' })
})

export const resetPassword = asyncHandler(async (request, response) => {
  const { token, password } = request.body
  if (typeof token !== 'string' || !isPassword(password)) {
    throw new ApiError(400, 'A valid reset token and password of at least 8 characters are required.')
  }
  const user = await User.findOne({
    resetTokenHash: hashResetToken(token),
    resetTokenExpiresAt: { $gt: new Date() },
    isVerified: true,
  }).select('+resetTokenHash +resetTokenExpiresAt +password +tokenVersion')
  if (!user) throw new ApiError(400, 'The password reset link is invalid or expired.')
  user.password = await bcrypt.hash(password, 12)
  user.resetTokenHash = undefined
  user.resetTokenExpiresAt = undefined
  user.tokenVersion += 1
  await user.save()
  response.json({ message: 'Password updated. Please sign in.' })
})

export const changePassword = asyncHandler(async (request, response) => {
  const { currentPassword, newPassword } = request.body
  if (typeof currentPassword !== 'string' || !isPassword(newPassword)) {
    throw new ApiError(400, 'Enter your current password and a new password of at least 8 characters.')
  }
  const user = await User.findById(request.user.id).select('+password +tokenVersion')
  if (!user || !user.password || !(await bcrypt.compare(currentPassword, user.password))) {
    throw new ApiError(400, 'Current password is incorrect.')
  }
  user.password = await bcrypt.hash(newPassword, 12)
  user.tokenVersion += 1
  await user.save()
  clearSessionCookie(response)
  response.json({ message: 'Password updated. Please sign in again.' })
})

export const currentUser = (request, response) => {
  response.json({ user: publicUser(request.user) })
}
