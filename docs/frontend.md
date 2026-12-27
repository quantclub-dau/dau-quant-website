# Quant Club DAU frontend

## Local use

Use Node 24 and npm. Install with `npm ci`, then start `npm run dev`. No account is required for local browsing. The original architecture plan also covers future operational work. This checkout does not deploy anything.

Run `npm run lint`, `npm run typecheck`, `npm run build`, then `npm test`. The smoke suite starts the production app on port 3046 and expects Chrome and the starter catalog. Set PLAYWRIGHT_CHANNEL to chromium for a preinstalled Playwright browser or PLAYWRIGHT_BASE_URL for another local server. Tests expect an unconfigured health endpoint and signed-out admin access.

## Content

The catalog contains starter lessons, links and original exercises. Review the materials before publishing. Each path includes three steps and links to the library. The weekly pick is manually assigned. Simulation values are illustrative. Market quotes are disabled until configured. The external competition sites on Radar are directories and do not indicate current registration status.

The public pages support the planned paths including session, research and problem details. Student articles, alumni, team members, upcoming events, photos, notices and opportunities appear only when records are available. Confirm the club's joining URL or contact details before announcing recruitment. Use the official logo file for print only if a higher-resolution original is available. The web header and favicon use a vector interpretation of the supplied small JPEG.

## Optional connected setup

1. In a fresh club-managed Supabase project, review and apply `supabase/migrations/0001_initial_schema.sql` followed by `supabase/migrations/0002_coordinators.sql`, `supabase/migrations/0003_quant_league.sql` and `supabase/migrations/0004_league_discovery.sql`. For an existing installation, review the changes and apply only missing migrations. See [launch and access setup](launch.md) for the first super admin.
2. Optionally import `supabase/seed.sql`. Recreate it with `npm run seed` using UTF-8. The seed skips conflicting rows. It creates no accounts or fabricated club records.
3. Copy .env.example to .env.local and fill the Supabase URL and public anonymous key together. Leave secrets out of Git. When configured, the public site reads published rows with the anonymous key. Missing collection records stay empty. Missing settings fall back to the starter defaults. The service role key is restricted to the protected Radar and Quant League jobs.
4. Configure email and optionally Google sign-in in Supabase, authorize the site’s /admin/callback URL and provision a verified coordinator account. Add its lowercase email, name and role to admin_users using the database dashboard. Sign in at /admin. Email links must be opened in the same browser. Test access with a non-admin account as well.
5. For signed uploads, supply the three server-only Cloudinary settings. Check the account’s PDF delivery policy and test photos and slides with real files. The editor accepts Cloudinary image URLs, and Markdown uses dollar-delimited KaTeX. Uploads made before saving or replacing a record may need manual cleanup in Cloudinary.
6. Use /admin/settings to edit homepage text, navigation, contacts, subjects, the workbench and market data. Set the registration URL only when a club form is available.
7. Rebuild after changing environment configuration. In a staging project verify sign-in, edits, draft visibility, media, upcoming and archived entries, keyboard photo navigation, downloads and calendar timestamps before launch. Admin saves invalidate the layout cache. Public data has a five-minute revalidation interval.

## Publication boundaries

The site has no live credentials in the repository. See the [launch guide](launch.md) for the review queue, scheduled jobs, encrypted backups, market feed and media cleanup. The health endpoint returns HTTP 503 while disconnected. No administrative access is granted in local catalog mode.
