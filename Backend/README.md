# Course Management API

## Configure

Copy `.env.example` to `.env` and set `MONGODB_URI`, `JWT_SECRET`, `OTP_SECRET`, OAuth credentials, and (if using password accounts) SMTP settings. Secrets stay in the backend `.env`, which is ignored by Git.

Create OAuth apps in Google Cloud Console and GitHub, then add their client IDs/secrets to the backend `.env`. Set each provider's callback URL to `{FRONTEND_URL}/api/auth/google/callback` or `{FRONTEND_URL}/api/auth/github/callback` (for local development, `http://localhost:5173/api/auth/google/callback` and `http://localhost:5173/api/auth/github/callback`). The frontend origin must proxy `/api` to this backend, as Vite does locally.

Google and GitHub sign-ins require a provider-verified email and create a verified account without sending an OTP. Email is still used for password-account verification and password-reset links. In development with no SMTP settings, password signups are automatically verified; production password signups require SMTP. OTP and password-reset email endpoints return `503` until SMTP is configured.

## Run locally

```sh
npm install
npm run dev
```

The API listens on `http://localhost:3001` by default. The server connects to MongoDB before accepting requests.

## Routes

- `POST /api/auth/signup`, `/login`, `/verify-email`, `/resend-otp`, `/logout`
- `POST /api/auth/forgot-password`, `/reset-password`, `/change-password`
- `GET /api/auth/google`, `/google/callback`, `/github`, `/github/callback`
- `GET /api/auth/me`
- `GET /api/courses`, `GET /api/courses/:courseName`, authenticated `GET /api/courses/id/:id`
- `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id`
- `GET /api/health`

Authentication uses an HTTP-only JWT cookie. Course creation requires a verified session; updates and deletes are restricted to the course creator.
