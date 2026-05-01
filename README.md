# BlockForge - Minecraft Hosting Platform

Custom full-stack Minecraft server hosting platform built with Next.js + Express + MongoDB, with Google OAuth, Lemon Squeezy payment flow, status pipeline, user dashboard, and admin operations.

## Tech Stack

- Frontend: Next.js (App Router) + Tailwind + custom CSS
- Backend: Express + MongoDB (Mongoose)
- Auth: Google OAuth (Passport)
- Payment: Lemon Squeezy (webhook-verified)
- Realtime: Socket.IO status updates
- Automation: node-cron expiry sweeps
- Email: Nodemailer (SMTP)

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Create env file:

```bash
cp .env.example .env
```

3. Fill required values in `.env` (Google OAuth, Mongo, Lemon Squeezy).

4. Start frontend + backend:

```bash
npm run dev
```

- Web app: http://localhost:3000
- API: http://localhost:4000

## Core Routes

- `/` Homepage with custom Minecraft-style sections
- `/configure` Server configuration + order creation + checkout redirect
- `/dashboard` User dashboard (servers, progress, payments, renewals)
- `/admin` Admin queue, status updates, completion actions
- `/payment/success` Success page that waits for verified webhook activation

## API Highlights

- `GET /api/plans` Active hosting plans
- `GET /api/auth/google` OAuth login
- `GET /api/auth/me` Current user
- `POST /api/orders` Create order + pending server request
- `POST /api/create-checkout` Lemon checkout URL
- `POST /api/lemon-webhook` Lemon webhook
- `GET /api/servers/mine` User servers + payments
- `GET /api/admin/stats` Admin metrics (admin role)
- `PATCH /api/admin/servers/:id/status` Status transition + complete details

## Data Models

- Users
- Plans
- Servers
- Orders
- Payments

All key schema fields requested in the brief are represented in `server/models`.

## Notes

- This system is designed for manual provisioning: admin marks lifecycle states and fills final server credentials.
- SMTP is optional in development. If not configured, email sends are logged instead.
- Server activation happens only after verified Lemon webhook events.
- Background image source: Wikimedia Commons `Minecraft_Classic_screenshot.jpg` (CC BY 3.0, attribution: Xbox México).
