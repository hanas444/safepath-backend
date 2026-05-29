# SafePath Backend

Backend API for the SafePath educational platform.

## Stack

- Node.js
- Express.js
- PostgreSQL
- Prisma
- Redis
- Zod
- Helmet
- JWT
- argon2

## Core backend modules

- Authentication with access and refresh tokens
- Role-based authorization with permission checks
- School data import for students and parents
- Reports and assignment workflows
- Appointment workflow
- Notifications
- Audit logging

## Local setup

1. Copy `.env.example` to `.env` and fill in the secrets.
2. Install dependencies with `npm install`.
3. Generate the Prisma client with `npm run prisma:generate`.
4. Apply the database schema with `npm run prisma:migrate`.
5. Start development with `npm run dev`.

## Docker

Build and run the stack locally:

```bash
docker compose up --build
```

## Scripts

- `npm run dev`
- `npm run build`
- `npm start`
- `npm run prisma:generate`
- `npm run prisma:migrate`

## Notes

- Refresh tokens are stored as hashed sessions in PostgreSQL.
- Refresh-token sessions can be listed and revoked per device/session.
- JWT and AES keys support comma-separated rotation values; the first key is used for new tokens/encryption and older keys are accepted for verification/decryption.
- Retention cleanup is available to super admins at `POST /maintenance/retention/run`.
- Import uploads are validated by file signature and can be scanned by an external engine with `UPLOAD_SCAN_COMMAND`.
- Redis is used for rate limiting.
- Imported accounts receive activation tokens and start inactive.
- The API is intentionally backend-only.
