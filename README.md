# Drive Hub

Next.js drive-style file sharing app with Stack Auth and Neon.

## Setup

```bash
pnpm install
pnpm prisma:generate
pnpm dev
```

## Environment

Copy `.env.example` to `.env.local` and set:

- `APP_URL`
- `DATABASE_URL` for Neon
- `NEXT_PUBLIC_STACK_PROJECT_ID`
- `NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY`
- `STACK_SECRET_SERVER_KEY`

## Notes

- File contents are encrypted in the browser with AES-GCM before upload.
- Uploads are stored locally in `storage/files`.
- Metadata, ownership, permissions, and share links live in Neon via Prisma.
- Stack Auth is used for login and account creation.
