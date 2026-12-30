import 'dotenv/config'
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.NODE_ENV = 'test'

const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const { default: Course } = await import('../src/models/Course.js')
const { hashOtp, hashResetToken } = await import('../src/utils/otp.js')
const { setTestTransportFactory } = await import('../src/utils/email.js')
const { setOAuthFetchForTest } = await import('../src/controllers/oauthController.js')

const runId = `${process.pid}_${Date.now()}`
const email = `owner_${runId}@example.test`
const unverifiedEmail = `unverified_${runId}@example.test`
const outsiderEmail = `outsider_${runId}@example.test`
const password = 'Test-password-123'
const sentMessages = []
let courseId
let courseName
let ownerAgent

function fakeMailTransport() {
  return {
    sendMail: async (message) => {
      sentMessages.push(message)
      return { accepted: [message.to] }
    },
  }
}

function latestOtp() {
  const match = sentMessages.at(-1)?.text.match(/\b(\d{6})\b/)
  assert.ok(match, 'email transport should receive a six-digit OTP')
  return match[1]
}

function latestResetToken() {
  const match = sentMessages.at(-1)?.text.match(/https?:\/\/\S+/)
  assert.ok(match, 'email transport should receive a reset URL')
  return new URL(match[0]).searchParams.get('token')
}

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'MONGODB_URI must be configured to run integration tests')
  assert.ok(process.env.JWT_SECRET?.length >= 32, 'JWT_SECRET must be configured to run integration tests')
  const databaseUrl = new URL(process.env.MONGODB_URI)
  databaseUrl.pathname = `/ct_${process.pid}_${Date.now().toString(36)}`
  await mongoose.connect(databaseUrl.toString(), { serverSelectionTimeoutMS: 10000 })
  setTestTransportFactory(fakeMailTransport)
  const hashedPassword = await bcrypt.hash(password, 4)
  await User.create([
    { name: 'Unverified Learner', email: unverifiedEmail, password: hashedPassword },
    { name: 'Verified Learner', email, password: hashedPassword, isVerified: true },
    { name: 'Another Learner', email: outsiderEmail, password: hashedPassword, isVerified: true },
  ])
})

after(async () => {
  try {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase()
  } finally {
    await mongoose.disconnect()
  }
})

test('authentication, email, password, and course APIs', async (t) => {
  await t.test('health endpoint responds after connecting to the isolated test database', async () => {
    const health = await request(app).get('/api/health')
    assert.equal(health.status, 200)
    assert.equal(health.body.status, 'ok')
  })

  await t.test('signup validates input and refuses email delivery without SMTP', async () => {
    const invalid = await request(app).post('/api/auth/signup').send({ name: 'X', email: 'bad', password: 'short' })
    assert.equal(invalid.status, 400)

    setTestTransportFactory(null)
    const noSmtp = await request(app).post('/api/auth/signup').send({ name: 'New Learner', email: `new_${runId}@example.test`, password })
    assert.equal(noSmtp.status, 503)
    setTestTransportFactory(fakeMailTransport)
  })

  await t.test('development signup accepts placeholder emails without SMTP', async () => {
    process.env.NODE_ENV = 'development'
    try {
      const devEmail = `dev_${runId}@example.test`
      const result = await request(app).post('/api/auth/signup').send({
        name: 'Development Learner',
        email: devEmail,
        password,
      })
      assert.equal(result.status, 201)
      assert.equal(result.body.requiresEmailVerification, false)
      assert.equal((await User.findOne({ email: devEmail })).isVerified, true)
      assert.equal((await request(app).post('/api/auth/login').send({ email: devEmail, password })).status, 200)
    } finally {
      process.env.NODE_ENV = 'test'
    }
  })

  await t.test('signup, resend OTP, reject wrong/expired codes, and verify email', async () => {
    const signup = await request(app).post('/api/auth/signup').send({
      name: 'New Learner',
      email: `new_${runId}@example.test`,
      password,
    })
    assert.equal(signup.status, 201)
    assert.match(sentMessages.at(-1).subject, /Verify/)
    const pendingUser = await User.findOne({ email: `new_${runId}@example.test` }).select('+password +otpHash')
    assert.notEqual(pendingUser.password, password)
    assert.notEqual(pendingUser.otpHash, latestOtp())

    const wrongOtp = await request(app).post('/api/auth/verify-email').send({ email: pendingUser.email, otp: '000000' })
    assert.equal(wrongOtp.status, 400)

    const resend = await request(app).post('/api/auth/resend-otp').send({ email: pendingUser.email })
    assert.equal(resend.status, 200)
    assert.match(resend.body.message, /If an unverified account exists/)
    const replacementOtp = latestOtp()
    const expiredUser = await User.create({
      name: 'Expired Learner',
      email: `expired_${runId}@example.test`,
      password: await bcrypt.hash(password, 4),
      otpHash: hashOtp('123456'),
      otpExpiresAt: new Date(Date.now() - 1000),
    })
    const expired = await request(app).post('/api/auth/verify-email').send({ email: expiredUser.email, otp: '123456' })
    assert.equal(expired.status, 400)

    const verified = await request(app).post('/api/auth/verify-email').send({ email: pendingUser.email, otp: replacementOtp })
    assert.equal(verified.status, 200)
    assert.equal((await User.findById(pendingUser.id)).isVerified, true)
  })

  await t.test('login, session, logout, and unverified login protection', async () => {
    const unverifiedLogin = await request(app).post('/api/auth/login').send({ email: unverifiedEmail, password })
    assert.equal(unverifiedLogin.status, 403)
    const badLogin = await request(app).post('/api/auth/login').send({ email, password: 'wrong-password' })
    assert.equal(badLogin.status, 401)

    ownerAgent = request.agent(app)
    const login = await ownerAgent.post('/api/auth/login').send({ email, password })
    assert.equal(login.status, 200)
    assert.equal(login.body.user.email, email)
    assert.match(login.headers['set-cookie'].join(';'), /HttpOnly/i)
    const me = await ownerAgent.get('/api/auth/me')
    assert.equal(me.status, 200)
    assert.equal(me.body.user.email, email)
  })

  await t.test('forgot/reset password uses a one-time expiring token', async () => {
    const unauthenticated = await request(app).post('/api/auth/change-password').send({ currentPassword: password, newPassword: 'New-password-123' })
    assert.equal(unauthenticated.status, 401)

    const forgot = await request(app).post('/api/auth/forgot-password').send({ email })
    assert.equal(forgot.status, 200)
    assert.match(sentMessages.at(-1).subject, /Reset/)
    const token = latestResetToken()
    const resetRecord = await User.findOne({ email }).select('+resetTokenHash')
    assert.notEqual(resetRecord.resetTokenHash, token)

    const reset = await request(app).post('/api/auth/reset-password').send({ token, password: 'Reset-password-123' })
    assert.equal(reset.status, 200)
    const expiredRecord = await User.findOne({ email }).select('+resetTokenHash +resetTokenExpiresAt')
    expiredRecord.resetTokenHash = hashResetToken('expired-reset-token')
    expiredRecord.resetTokenExpiresAt = new Date(Date.now() - 1000)
    await expiredRecord.save()
    const expiredReset = await request(app).post('/api/auth/reset-password').send({
      token: 'expired-reset-token',
      password: 'Another-password-123',
    })
    assert.equal(expiredReset.status, 400)
    const oldLogin = await request(app).post('/api/auth/login').send({ email, password })
    assert.equal(oldLogin.status, 401)
    const newLogin = await request(app).post('/api/auth/login').send({ email, password: 'Reset-password-123' })
    assert.equal(newLogin.status, 200)
  })

  await t.test('course read is public; create/update/delete require a verified owner', async () => {
    const publicList = await request(app).get('/api/courses')
    assert.equal(publicList.status, 200)
    assert.ok(Array.isArray(publicList.body.courses))

    const course = {
      courseName: `Integration Course ${runId}`,
      description: 'A focused course for API integration testing.',
      instructor: 'Test Instructor',
      duration: '4 weeks',
      level: 'Beginner',
      category: 'Testing',
      price: 0,
    }
    courseName = course.courseName
    const denied = await request(app).post('/api/courses').send(course)
    assert.equal(denied.status, 401)
    assert.equal((await request(app).put('/api/courses/not-an-id').send(course)).status, 401)
    assert.equal((await request(app).delete('/api/courses/not-an-id')).status, 401)

    const owner = request.agent(app)
    const ownerLogin = await owner.post('/api/auth/login').send({ email, password: 'Reset-password-123' })
    assert.equal(ownerLogin.status, 200)
    const invalid = await owner.post('/api/courses').send({ ...course, level: 'Expert' })
    assert.equal(invalid.status, 400)

    const created = await owner.post('/api/courses').send(course)
    assert.equal(created.status, 201)
    courseId = created.body.course._id
    const editDetails = await owner.get(`/api/courses/id/${courseId}`)
    assert.equal(editDetails.status, 200)
    assert.equal(editDetails.body.course._id, courseId)
    const listed = await request(app).get('/api/courses')
    assert.ok(listed.body.courses.some((item) => item._id === courseId))
    const detail = await request(app).get(`/api/courses/${encodeURIComponent(courseName.toUpperCase())}`)
    assert.equal(detail.status, 200)
    assert.equal(detail.body.course._id, courseId)

    const outsider = request.agent(app)
    const outsiderLogin = await outsider.post('/api/auth/login').send({ email: outsiderEmail, password })
    assert.equal(outsiderLogin.status, 200)
    const forbiddenUpdate = await outsider.put(`/api/courses/${courseId}`).send({ ...course, courseName: `${courseName} Changed` })
    assert.equal(forbiddenUpdate.status, 403)
    const forbiddenDelete = await outsider.delete(`/api/courses/${courseId}`)
    assert.equal(forbiddenDelete.status, 403)

    const update = await owner.put(`/api/courses/${courseId}`).send({ ...course, courseName: `${courseName} Updated`, price: 19.99 })
    assert.equal(update.status, 200)
    assert.equal(update.body.course.price, 19.99)
    const deleted = await owner.delete(`/api/courses/${courseId}`)
    assert.equal(deleted.status, 200)
    const missing = await request(app).get(`/api/courses/${encodeURIComponent(`${courseName} Updated`)}`)
    assert.equal(missing.status, 404)
  })

  await t.test('change password and logout revoke existing JWT sessions', async () => {
    const changing = request.agent(app)
    const login = await changing.post('/api/auth/login').send({ email, password: 'Reset-password-123' })
    assert.equal(login.status, 200)
    const changed = await changing.post('/api/auth/change-password').send({
      currentPassword: 'Reset-password-123',
      newPassword: 'Changed-password-123',
    })
    assert.equal(changed.status, 200)
    assert.equal((await changing.get('/api/auth/me')).status, 401)
    assert.equal((await request(app).post('/api/auth/login').send({ email, password: 'Reset-password-123' })).status, 401)

    const current = request.agent(app)
    assert.equal((await current.post('/api/auth/login').send({ email, password: 'Changed-password-123' })).status, 200)
    assert.equal((await current.post('/api/auth/logout')).status, 200)
    assert.equal((await current.get('/api/auth/me')).status, 401)
  })

  await t.test('Google and GitHub OAuth validate state, verified emails, and create sessions', async () => {
    const envKeys = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET', 'FRONTEND_URL']
    const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]))
    envKeys.forEach((key) => { delete process.env[key] })
    const disabledProviders = await request(app).get('/api/auth/oauth/providers')
    assert.deepEqual(disabledProviders.body, { google: false, github: false })
    process.env.GOOGLE_CLIENT_ID = 'google-test-client'
    process.env.GOOGLE_CLIENT_SECRET = 'google-test-secret'
    process.env.GITHUB_CLIENT_ID = 'github-test-client'
    process.env.GITHUB_CLIENT_SECRET = 'github-test-secret'
    process.env.FRONTEND_URL = 'http://localhost:5173'

    try {
      const enabledProviders = await request(app).get('/api/auth/oauth/providers')
      assert.deepEqual(enabledProviders.body, { google: true, github: true })
      let oauthRequests = 0
      let googleEmailVerified = false
      setOAuthFetchForTest(async (url, options) => {
        oauthRequests += 1
        if (url === 'https://oauth2.googleapis.com/token') {
          assert.equal(new URLSearchParams(options.body).get('client_secret'), 'google-test-secret')
          return Response.json({ access_token: 'google-test-token' })
        }
        if (url === 'https://openidconnect.googleapis.com/v1/userinfo') {
          return Response.json({
            sub: 'google-user-123',
            email: `google_${runId}@example.test`,
            email_verified: googleEmailVerified,
            name: 'Google Learner',
          })
        }
        if (url === 'https://github.com/login/oauth/access_token') {
          assert.equal(new URLSearchParams(options.body).get('client_secret'), 'github-test-secret')
          return Response.json({ access_token: 'github-test-token' })
        }
        if (url === 'https://api.github.com/user') {
          return Response.json({ id: 456789, login: 'github-learner', name: 'GitHub Learner' })
        }
        if (url === 'https://api.github.com/user/emails') {
          return Response.json([
            { email: `google_${runId}@example.test`, primary: true, verified: true },
          ])
        }
        throw new Error(`Unexpected OAuth request: ${url}`)
      })

      const csrfAgent = request.agent(app)
      const kickoff = await csrfAgent.get('/api/auth/google')
      const kickoffUrl = new URL(kickoff.headers.location)
      assert.equal(kickoffUrl.origin, 'https://accounts.google.com')
      assert.equal(kickoffUrl.searchParams.get('client_id'), 'google-test-client')
      const csrfFailure = await csrfAgent.get('/api/auth/google/callback?code=not-used&state=invalid-state')
      assert.equal(csrfFailure.status, 302)
      assert.match(csrfFailure.headers.location, /oauthError=oauth_failed/)
      assert.equal(oauthRequests, 0)

      const unverifiedAgent = request.agent(app)
      const unverifiedStart = await unverifiedAgent.get('/api/auth/google')
      const unverifiedState = new URL(unverifiedStart.headers.location).searchParams.get('state')
      const unverifiedCallback = await unverifiedAgent.get(`/api/auth/google/callback?code=google-code&state=${unverifiedState}`)
      assert.match(unverifiedCallback.headers.location, /oauthError=oauth_failed/)
      assert.equal(await User.countDocuments({ email: `google_${runId}@example.test` }), 0)
      googleEmailVerified = true

      const googleAgent = request.agent(app)
      const googleStart = await googleAgent.get('/api/auth/google')
      const googleState = new URL(googleStart.headers.location).searchParams.get('state')
      const googleCallback = await googleAgent.get(`/api/auth/google/callback?code=google-code&state=${googleState}`)
      assert.equal(googleCallback.status, 302)
      assert.equal(googleCallback.headers.location, 'http://localhost:5173/')
      const googleSession = await googleAgent.get('/api/auth/me')
      assert.equal(googleSession.status, 200)
      assert.equal(googleSession.body.user.email, `google_${runId}@example.test`)

      const oauthUser = await User.findOne({ email: `google_${runId}@example.test` }).select('+password')
      assert.equal(oauthUser.isVerified, true)
      assert.equal(oauthUser.oauthProviders.googleId, 'google-user-123')
      assert.equal(oauthUser.password, undefined)
      const passwordLogin = await request(app).post('/api/auth/login').send({
        email: oauthUser.email,
        password: 'Any-password-123',
      })
      assert.equal(passwordLogin.status, 401)

      const githubAgent = request.agent(app)
      const githubStart = await githubAgent.get('/api/auth/github')
      const githubState = new URL(githubStart.headers.location).searchParams.get('state')
      const githubCallback = await githubAgent.get(`/api/auth/github/callback?code=github-code&state=${githubState}`)
      assert.equal(githubCallback.status, 302)
      const githubSession = await githubAgent.get('/api/auth/me')
      assert.equal(githubSession.status, 200)
      assert.equal(githubSession.body.user.email, oauthUser.email)
      const linkedUser = await User.findById(oauthUser.id)
      assert.equal(linkedUser.oauthProviders.githubId, '456789')
      assert.equal(await User.countDocuments({ email: oauthUser.email }), 1)
    } finally {
      setOAuthFetchForTest(null)
      envKeys.forEach((key) => {
        if (previousEnv[key] === undefined) delete process.env[key]
        else process.env[key] = previousEnv[key]
      })
    }
  })
})
