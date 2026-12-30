import nodemailer from 'nodemailer'
import ApiError from './ApiError.js'

let testTransportFactory

function getTransport() {
  if (testTransportFactory) return testTransportFactory()
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !process.env.SMTP_FROM) {
    throw new ApiError(503, 'Email delivery is not configured. Set the SMTP environment variables.')
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  })
}

export function hasAnySmtpConfiguration() {
  return ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD', 'SMTP_FROM']
    .some((key) => Boolean(process.env[key]))
}

export function assertEmailConfigured() {
  getTransport()
}

export function setTestTransportFactory(factory) {
  if (process.env.NODE_ENV !== 'test') throw new Error('Test mail transport is only available in test mode')
  testTransportFactory = factory
}

export async function sendOtpEmail(email, otp) {
  await getTransport().sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Verify your Course Management account',
    text: `Your verification code is ${otp}. It expires in 10 minutes.`,
    html: `<p>Your verification code is <strong>${otp}</strong>.</p><p>It expires in 10 minutes.</p>`,
  })
}

export async function sendPasswordResetEmail(email, url) {
  await getTransport().sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: 'Reset your Course Management password',
    text: `Use this link to reset your password. It expires in 15 minutes: ${url}`,
    html: `<p><a href="${url}">Reset your password</a></p><p>This link expires in 15 minutes.</p>`,
  })
}
