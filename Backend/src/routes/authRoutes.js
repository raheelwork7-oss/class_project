import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import authenticate from '../middleware/authenticate.js'
import { finishOAuth, oauthProviderStatus, startOAuth } from '../controllers/oauthController.js'
import {
  changePassword,
  currentUser,
  forgotPassword,
  login,
  logout,
  resendOtp,
  resetPassword,
  signup,
  verifyEmail,
} from '../controllers/authController.js'

const router = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Try again later.' },
})

router.post('/signup', authLimiter, signup)
router.post('/login', authLimiter, login)
router.get('/oauth/providers', oauthProviderStatus)
router.get('/google', authLimiter, startOAuth('google'))
router.get('/google/callback', authLimiter, finishOAuth('google'))
router.get('/github', authLimiter, startOAuth('github'))
router.get('/github/callback', authLimiter, finishOAuth('github'))
router.post('/verify-email', authLimiter, verifyEmail)
router.post('/resend-otp', authLimiter, resendOtp)
router.post('/logout', authenticate, logout)
router.post('/forgot-password', authLimiter, forgotPassword)
router.post('/reset-password', authLimiter, resetPassword)
router.post('/change-password', authenticate, authLimiter, changePassword)
router.get('/me', authenticate, currentUser)

export default router
