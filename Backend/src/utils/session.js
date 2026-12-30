import jwt from 'jsonwebtoken'

const COOKIE_NAME = 'nexus_token'

export function setSessionCookie(response, user) {
  const token = jwt.sign({ sub: user.id, ver: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: '1h' })
  response.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 60 * 60 * 1000,
    path: '/',
  })
}

export function clearSessionCookie(response) {
  response.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  })
}
