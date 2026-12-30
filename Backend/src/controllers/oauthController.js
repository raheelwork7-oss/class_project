import { randomBytes, timingSafeEqual } from 'node:crypto'
import User from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import { setSessionCookie } from '../utils/session.js'
import { isEmail, normalizeEmail } from '../utils/validation.js'

const STATE_COOKIE_TTL_MS = 10 * 60 * 1000
const oauthStateCookie = (provider) => `oauth_${provider}_state`

class OAuthProviderError extends Error {}

let oauthFetch = (...args) => fetch(...args)

export function setOAuthFetchForTest(fetcher) {
  if (process.env.NODE_ENV !== 'test') throw new Error('OAuth fetch override is only available in test mode')
  oauthFetch = fetcher || ((...args) => fetch(...args))
}

function frontendBaseUrl() {
  return process.env.FRONTEND_URL || 'http://localhost:5173'
}

function getProviderConfig(provider) {
  const prefix = provider.toUpperCase()
  const clientId = process.env[`${prefix}_CLIENT_ID`]
  const clientSecret = process.env[`${prefix}_CLIENT_SECRET`]
  if (!clientId || !clientSecret) return null

  return {
    clientId,
    clientSecret,
    redirectUri: new URL(`/api/auth/${provider}/callback`, frontendBaseUrl()).toString(),
  }
}

export function oauthProviderStatus(_request, response) {
  response.json({
    google: Boolean(getProviderConfig('google')),
    github: Boolean(getProviderConfig('github')),
  })
}

function redirectToLogin(response, oauthError) {
  const url = new URL('/login', frontendBaseUrl())
  url.searchParams.set('oauthError', oauthError)
  return response.redirect(url.toString())
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: STATE_COOKIE_TTL_MS,
    path: '/api/auth',
  }
}

export function startOAuth(provider) {
  return (request, response) => {
    const config = getProviderConfig(provider)
    if (!config) return redirectToLogin(response, `${provider}_not_configured`)

    const state = randomBytes(32).toString('hex')
    response.cookie(oauthStateCookie(provider), state, cookieOptions())
    const authorizationUrl = new URL(
      provider === 'google' ? 'https://accounts.google.com/o/oauth2/v2/auth' : 'https://github.com/login/oauth/authorize',
    )
    authorizationUrl.searchParams.set('client_id', config.clientId)
    authorizationUrl.searchParams.set('redirect_uri', config.redirectUri)
    authorizationUrl.searchParams.set('response_type', 'code')
    authorizationUrl.searchParams.set('scope', provider === 'google' ? 'openid email profile' : 'read:user user:email')
    authorizationUrl.searchParams.set('state', state)
    if (provider === 'google') authorizationUrl.searchParams.set('prompt', 'select_account')
    response.redirect(authorizationUrl.toString())
  }
}

async function fetchOAuthJson(url, options) {
  let response
  try {
    response = await oauthFetch(url, { ...options, signal: AbortSignal.timeout(10000) })
  } catch (error) {
    if (error instanceof TypeError || error.name === 'AbortError' || error.name === 'TimeoutError') {
      throw new OAuthProviderError('The identity provider could not be reached.')
    }
    throw error
  }
  if (!response.ok) throw new OAuthProviderError('The identity provider rejected the request.')
  try {
    return await response.json()
  } catch {
    throw new OAuthProviderError('The identity provider returned an invalid response.')
  }
}

async function exchangeCode(provider, code, config) {
  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    redirect_uri: config.redirectUri,
    grant_type: 'authorization_code',
  })
  const url = provider === 'google'
    ? 'https://oauth2.googleapis.com/token'
    : 'https://github.com/login/oauth/access_token'
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }
  const tokenResponse = await fetchOAuthJson(url, { method: 'POST', headers, body })
  if (typeof tokenResponse.access_token !== 'string') throw new OAuthProviderError('The identity provider returned no access token.')
  return tokenResponse.access_token
}

async function getGoogleIdentity(accessToken) {
  const profile = await fetchOAuthJson('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (typeof profile.sub !== 'string' || profile.email_verified !== true) {
    throw new OAuthProviderError('Google did not return a verified email address.')
  }
  return { id: profile.sub, email: profile.email, name: profile.name }
}

async function getGitHubIdentity(accessToken) {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'CourseFlow',
  }
  const profile = await fetchOAuthJson('https://api.github.com/user', { headers })
  const emails = await fetchOAuthJson('https://api.github.com/user/emails', { headers })
  const primaryEmail = Array.isArray(emails)
    ? emails.find((email) => email.primary === true && email.verified === true)
    : null
  if (profile.id === undefined || !primaryEmail) {
    throw new OAuthProviderError('GitHub did not return a verified primary email address.')
  }
  return { id: String(profile.id), email: primaryEmail.email, name: profile.name || profile.login }
}

async function resolveUser(provider, identity) {
  const email = normalizeEmail(identity.email)
  if (!isEmail(email)) throw new OAuthProviderError('The identity provider did not return a valid email address.')

  const idField = `${provider}Id`
  const user = await User.findOne({ [`oauthProviders.${idField}`]: identity.id }).select('+tokenVersion')
  if (user) return user

  const matchingUser = await User.findOne({ email }).select('+tokenVersion +otpHash +otpExpiresAt')
  if (matchingUser) {
    matchingUser.oauthProviders = matchingUser.oauthProviders || {}
    matchingUser.oauthProviders[idField] = identity.id
    matchingUser.isVerified = true
    matchingUser.otpHash = undefined
    matchingUser.otpExpiresAt = undefined
    await matchingUser.save()
    return matchingUser
  }

  const name = typeof identity.name === 'string' && identity.name.trim()
    ? identity.name.trim().slice(0, 80)
    : email.split('@')[0].slice(0, 80)
  return User.create({
    name: name.length >= 2 ? name : `${name} User`,
    email,
    isVerified: true,
    oauthProviders: { [idField]: identity.id },
  })
}

export function finishOAuth(provider) {
  return asyncHandler(async (request, response) => {
    const stateCookie = oauthStateCookie(provider)
    const expectedState = request.cookies?.[stateCookie] || ''
    const actualState = typeof request.query.state === 'string' ? request.query.state : ''
    response.clearCookie(stateCookie, { ...cookieOptions(), maxAge: undefined })

    const config = getProviderConfig(provider)
    if (!config) return redirectToLogin(response, `${provider}_not_configured`)
    if (request.query.error || !request.query.code) return redirectToLogin(response, 'oauth_cancelled')

    const expected = Buffer.from(expectedState)
    const actual = Buffer.from(actualState)
    if (!expected.length || expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
      return redirectToLogin(response, 'oauth_failed')
    }

    let identity
    try {
      const accessToken = await exchangeCode(provider, request.query.code, config)
      identity = provider === 'google'
        ? await getGoogleIdentity(accessToken)
        : await getGitHubIdentity(accessToken)
    } catch (error) {
      if (error instanceof OAuthProviderError) return redirectToLogin(response, 'oauth_failed')
      throw error
    }

    const user = await resolveUser(provider, identity)
    setSessionCookie(response, user)
    response.redirect(new URL('/', frontendBaseUrl()).toString())
  })
}
