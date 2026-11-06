# TourDesk: resources, finance and tours

Next.js (App Router, TSX) frontend, NestJS API, MySQL, pnpm workspace.

## Run it

```bash
docker compose up -d                       # MySQL on :3306 (or point .env at your own MySQL)
cp apps/api/.env.example apps/api/.env     # set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
cp apps/web/.env.example apps/web/.env.local
pnpm install
pnpm dev:api    # http://localhost:4000/api
pnpm dev:web    # http://localhost:3000
```

On first start the API creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Sign in at `/login`, then add operators under **Users**.

## What each visitor sees

| Area | Public | Operator | Admin |
|---|---|---|---|
| Blog (`/`, `/blog/:slug`), published posts only | yes | yes | yes |
| Dashboard overview | no | yes | yes |
| Tours, resources, finance: view, add, edit | no | yes | yes |
| Blog posts: write, publish | no | yes | yes |
| Delete tours, resources, transactions, posts | no | no | yes |
| Users: create, disable, delete | no | no | yes |

Rules live in the API (`@Roles(...)` on each route), so they hold even if someone calls the API directly. The UI only hides what a role can't do.
Every API route requires login unless marked `@Public()` (only login and the two blog read routes are).

## Layout

```
apps/api/src
  common/      roles, @Public/@Roles decorators, JWT + role guards, generic CRUD service
  auth/ users/ blog/ resources/ finance/ tours/
apps/web/src
  app/                 public blog, login, logout
  app/dashboard/       overview, tours, resources, finance, posts, users + server actions
  lib/api.ts           server-side API client (reads the login cookie)
```

## Before production

- Set `DB_SYNC=false` and add migrations. `synchronize` is on for development only.
- Use a long random `JWT_SECRET` and change the seeded admin password.
- Serve the web app over HTTPS (the login cookie is `secure` in production).
- The tours page loads each tour's profit with one request per tour. Fine for hundreds of tours; add a combined endpoint if you grow past that.
