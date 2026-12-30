import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'

function hash(value) {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET
  if (!secret) throw new Error('OTP_SECRET or JWT_SECRET is required')
  return createHmac('sha256', secret).update(value).digest('hex')
}

export function createOtp() {
  return randomInt(100000, 1000000).toString()
}

export function hashOtp(otp) {
  return hash(otp)
}

export function verifyOtp(otp, storedHash) {
  if (!storedHash) return false
  const candidate = Buffer.from(hash(otp), 'hex')
  const stored = Buffer.from(storedHash, 'hex')
  return candidate.length === stored.length && timingSafeEqual(candidate, stored)
}

export function hashResetToken(token) {
  return hash(token)
}
