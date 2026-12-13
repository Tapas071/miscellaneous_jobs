# Daymark and small utilities

Daymark is a personal daily-tracking app built with Next.js, Better Auth, Drizzle ORM, and Neon Postgres. It supports email/password accounts and private check-ins for meditation, wake-up/bedtime, completed tasks, water, and notes. The existing QR generator and memory-game routes remain available.

## Local setup

1. Configure `.env` with `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`. See `.sample.env` for variable names; never commit real environment values.
2. Install project dependencies with `npm install`.
3. Generate and apply the database migration with `npm run db:generate` and `npm run db:migrate`.
4. Run `npm run dev`, then create an account at `/sign-up` and visit `/`.

See [ACTION_PLAN.md](ACTION_PLAN.md) for deployment steps, security boundaries, and the next product increments.

## API reference and smoke checks

- Swagger UI: visit `/api-docs` after starting the app.
- OpenAPI JSON: `/api/auth/open-api/generate-schema`.
- REST Client request inventory and smoke calls: [api-tests.rest](api-tests.rest).
- The only HTTP route handler is Better Auth's `/api/auth/*` catch-all. Daily tracking uses authenticated Next.js Server Actions, not a separately published REST API.

## Authorization boundaries

- Public routes: landing page, sign-in, sign-up, QR generator, memory game, API docs, and auth endpoints that implement public sign-up/sign-in flows.
- Protected pages: `/` is the authenticated dashboard and validates the Better Auth session server-side. `/dashboard` redirects to `/`. Signed-out users are redirected to `/sign-in`; `/sign-up` remains available from the sign-in page.
- Protected data operations: saving and deleting daily entries uses `requireUser()` and scopes every database query or write to `session.user.id`.
- Protected session/JWT operations: `/api/auth/token` and Better Auth account/session management endpoints require an authenticated session; never rely only on the presence of a session cookie.
- The JWT is short-lived (15 minutes). The 30-day session is the refresh lifetime and can be revoked through Better Auth sign-out/session endpoints.
- Header authentication: Better Auth bearer support accepts `Authorization: Bearer <signed-session-token>` on API requests. Use the `set-auth-token` response header from sign-in/sign-up to test or consume bearer authentication. Do not send the 15-minute JWT as a bearer session token unless a JWT-verifying API is configured to verify it.

## Daily news email

The dashboard includes an **Email today's top 10** button. It calls `POST /api/news/daily-mail`, uses the signed-in user's email, fetches recent Google News RSS stories, summarizes the top 10 with Gemini, and sends the HTML digest through Resend.

Configure `GEMINI_API_KEY`, `RESEND_API_KEY`, and optionally `NEWS_EMAIL_FROM` and `NEWS_EMAIL_TO` in the environment. `NEWS_EMAIL_FROM` must use a sender identity/domain verified by Resend. `NEWS_EMAIL_TO` overrides the signed-in user's address. Resend's test sender can only send to restricted test addresses.

## Meditation tracking

The dashboard logs meditation minutes as part of each user's daily check-in. It shows the current streak, active meditation days over the last 365 days, a 365-day activity heatmap, and the latest check-ins. Editing today's date updates the existing entry.


// Find your database in the storingguru@gmail.com and login with the gmail id