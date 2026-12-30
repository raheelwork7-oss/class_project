# CourseFlow frontend

## Run locally

Install dependencies and start Vite:

```sh
npm install
npm run dev
```

The development server proxies `/api` requests to `http://localhost:3001`. Start the backend separately and configure its `.env` before using authentication or course-management features.

## Available screens

- Sign up, email verification, login, forgot/reset password, and change password
- Dashboard and public course catalogue/details
- Authenticated course creation and owner-only edit/delete

Authentication uses the backend's HTTP-only session cookie; the frontend does not store JWTs.
