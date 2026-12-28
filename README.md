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

Profile photo uploads allow images up to 5 MB. Sign-in photo slides support up to 10 images per batch, 5 MB each, and 12 MB total. Configure MySQL with `max_allowed_packet` of at least 16 MB (the bundled Docker service uses 16 MB). For an external MySQL server, update its server configuration and restart MySQL.

On first start the API creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Sign in at `/`, then add operators under **Accounts**.

Admins can review account totals and all-time expense, blog post, tour, and resource creation counts on **Users → User overview**. New records track their creator account; older expenses and posts can use their saved creator names, but existing tours and resources have no creator history and are not attributed.

## What each visitor sees

| Area | Public | Operator | Admin |
|---|---|---|---|
| Published blog posts | yes | yes | yes |
| Blog view (`/dashboard/blog/view`) | no | yes | yes |
| Blog settings (`/dashboard/blog/settings`) | no | no | yes |
| Dashboard overview | no | yes | yes |
| Tours, resources, finance: view, add, edit | no | yes | yes |
| Blog posts: write, publish | no | yes | yes |
| Delete tours, resources, transactions, posts | no | no | yes |
| Users: create, disable, delete | no | no | yes |

Rules live in the API (`@Roles(...)` on each route), so they hold even if someone calls the API directly. The UI only hides what a role can't do.
Every API route requires login unless marked `@Public()` (login and published blog content are public).

## Layout

```
apps/api/src
  common/      roles, @Public/@Roles decorators, JWT + role guards, generic CRUD service
  auth/ users/ blog/ resources/ finance/ tours/
apps/web/src
  app/                 sign-in, login, authenticated blog reader, logout
  app/dashboard/       overview, tours, resources, finance, blog, users + server actions
  lib/api.ts           server-side API client (reads the login cookie)
```

## Before production

- Set `DB_SYNC=false` and add migrations. `synchronize` is on for development only.
- Run the web and API as separate Node.js services in production. For Plesk, use the repository root as the web application root and `app.js` as the startup file; it serves the built Next.js app on the platform-provided `PORT`. The root `start` script also launches the web workspace; configure `API_URL` for the web service and `WEB_ORIGIN` for the API.
- Include the nullable `profilePhoto` (`LONGBLOB`) and `profilePhotoMimeType` columns on `users` in the production migration.
- Include the nullable `sliderPostIds` column on `blog_settings` in the production migration.
- Include nullable `siteLogo` (`LONGBLOB`), `siteLogoMimeType` (`VARCHAR(32)`), `siteFavicon` (`LONGBLOB`), and `siteAppleIcon` (`LONGBLOB`) columns on `blog_settings` for cross-browser site icons.
- Include nullable `telegramUrl` (`VARCHAR(255)`, default `https://t.me/Gutema_Wendimu`), `whatsappUrl`, `linkedinUrl`, `facebookUrl`, `instagramUrl`, `wechatUrl`, `youtubeUrl`, `tiktokUrl`, and `xUrl` (`VARCHAR(255)`, nullable), plus nullable `customSocialLinks` (`TEXT`) on `blog_settings` for dashboard social-media links.
- The dashboard logo upload also writes the ICO to `apps/web/public/favicon.ico`; the web runtime needs permission to update that file.
- Include the nullable `sliderPhoto` (`LONGBLOB`) and `sliderPhotoMimeType` columns on `posts` in the production migration.
- Include the nullable `sliderPhotoTitle` (`VARCHAR(160)`) and `sliderPhotoDescription` (`TEXT`) columns, the `sliderPhotoCropX` and `sliderPhotoCropY` (`INT`, default 50) columns, and `sliderPhotoRotation` (`INT`, default 0) on `posts` in the production migration.
- Create the standalone `blog_slider_photos` table for sign-in slides, with `image` (`LONGBLOB`), `mimeType`, `title`, `description`, `cropX` and `cropY` (`INT`, default 50), `rotation` (`INT`, default 0), and `createdAt` columns. When upgrading an existing database, retain its existing photo rows and drop the obsolete `postId` column and index.
- Include the nullable `createdById` columns on transactions, posts, tours, and resources in the production migration.
- Apply `apps/api/migrations/20261129-add-tour-departure.sql` to add `departure` (`VARCHAR(255)`, default empty string) to `tours` when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261201-create-investment-initiatives.sql` to create the investment register when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261202-create-business-initiatives.sql` to create the business initiative register when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261213-create-dns-addresses.sql` to create the DNS Address account directory when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261213-update-dns-addresses-status.sql` after creating the DNS Address table when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261217-add-dns-address-sort-order.sql` to enable manual DNS account ordering when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261221-create-shared-resource-table.sql` to support inventory for newly added locations when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261213-add-user-password-change-required.sql` to require users to change an administrator-reset password when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261213-add-minimum-password-length.sql` to store the configurable minimum password length when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261216-add-transaction-today-at.sql` to store the required “Today at” detail for expenses when `DB_SYNC=false`.
- Apply `apps/api/migrations/20261223-add-edir-expense-transactions.sql` to add linked Edir expense entries and backfill existing contributions when `DB_SYNC=false`. With development schema sync enabled, startup also backfills existing Edir records.
- Apply `apps/api/migrations/20261226-link-edir-contribution-debt-payments.sql` to link Edir contributions to missed-contribution debt payments when `DB_SYNC=false`. Creating, editing, or deleting a contribution recalculates its linked payment; existing records are reconciled when debts are listed.
- Set `ACCOUNT_VAULT_KEY` to a base64-encoded random 32-byte key (generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`) to save or reveal encrypted account passwords and recovery secrets. Back up this key securely; losing or changing it makes existing secrets unreadable.
- Include all `ResourceStatus` values in the `status` enum on each resource table (`resources-home`, `resources-gutema`, `resources-biftu`, `resources-hayu`, `resources-asanti`, and `resources-shared`). The API adds any missing enum values during startup.
- Add `failedLoginAttempts` (`INT`, default 0) and nullable `lockedUntil` (`DATETIME`) to `users`. Create `security_settings` with singleton `id`, `inactivityTimeoutMinutes`, `failedLoginLimit`, `lockoutDurationMinutes`, and `maxBrowserSessions` (`INT`) columns, and `security_sessions` with `id` (`VARCHAR(36)` primary key), `userId` (`INT`), `lastActivityAt` and `expiresAt` (`DATETIME`) columns. Seed `security_settings` row `id = 1` with `30, 5, 15, 3` respectively.
- Add `datePrecision` (`ENUM('day','month','year')`, default `day`) to `savings_contributions`. Add nullable `date` (`DATE`) and `datePrecision` (`ENUM('day','month','year')`) to `other_savings`, and backfill existing rows from `DATE(createdAt)` with precision `day`.
- Create the `visited_places` table and the `visited_place_links` join table for saved GPS locations and their two-way links.
- Use a long random `JWT_SECRET` and change the seeded admin password.
- Serve the web app over HTTPS (the login cookie is `secure` in production).
- The tours page loads each tour's profit with one request per tour. Fine for hundreds of tours; add a combined endpoint if you grow past that.
