# KIDAKKAN ORIDAM — Room Sharing & Roommate Marketplace

Full-stack room-sharing and roommate-finding marketplace focused on Kerala, India, built with the red-and-white gradient design system (`#E53945`, `#C81E32`, `#FFF0F1`, `#FFFFFF`, `#FAFAFA`, `#171717`, `#737373`).

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React
- **Backend:** Next.js Route Handlers (REST API)
- **Database:** Prisma ORM + SQLite for local development (switch `provider = "postgresql"` in `prisma/schema.prisma` for production)
- **Security:** `bcryptjs` password hashing (cost 12), DB-backed SHA-256 hashed HttpOnly/SameSite=Lax session cookies, 5-role server-side RBAC (`USER`, `HOST`, `MODERATOR`, `ADMIN`, `SUPER_ADMIN`), audit logging, CSRF origin checks, rate limiting, Zod validation, and magic-byte image upload validation.
- **Mobile & PWA:** Mobile-first responsive layouts, fixed bottom navigation (`Home`, `Explore`, `Post`, `Messages`, `Profile`), installable `manifest.json`, and service worker (`public/sw.js`).

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Push schema & generate Prisma Client
npm run db:push
npm run db:generate

# 3. Run development server
npm run dev
```

## Initial Super Admin Setup (No Hardcoded Credentials)
Set these environment variables in `.env` before running `npm run db:seed`:
```env
INITIAL_SUPER_ADMIN_NAME="Your Name"
INITIAL_SUPER_ADMIN_EMAIL="you@example.com"
INITIAL_SUPER_ADMIN_PASSWORD="StrongPassword123!"
```
Never commit real credentials to version control.

## Key Routes
- `/` — Home (Hero carousel, search card, featured rooms, popular locations, roommates)
- `/explore` — Filterable room listings with Grid/List toggle and mobile filter drawer
- `/rooms/[id]` — Room details with gallery lightbox, reviews (genuine only), join requests, messaging & report listing
- `/post` & `/rooms/[id]/edit` — 7-step room posting wizard
- `/roommates` — Browse & publish roommate profiles
- `/messages` — Private conversation inbox & chat
- `/dashboard` — User & Host dashboard (My Listings, Requests, Saved Rooms, Alerts, Profile)
- `/control-center` — Separate Management Dashboard (RBAC protected: Moderator / Admin / Super Admin)
- `/auth` — Login & Registration (User or Host only — no public admin registration)
- `/how-it-works` — Product & safety guide
