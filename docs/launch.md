# Quant Club DAU launch guide

## Local site

Use Node 24, run `npm ci` and `npm run dev`, then open [the local website](http://localhost:3000). No external credentials are required for reading, the workbench, filters or device progress. The local catalog contains the seven portraits, contact details, 30 exercises, three study notes, eight resources and four roadmaps. Approve the learning material before publishing. Sessions and Radar stay empty until real entries are approved.

The [club announcement](https://www.instagram.com/p/DesST2TjU3X/) supplies six of the original images in `public/team`. [Madhav’s personal portrait](https://madhavthesiya.pages.dev/assets/portrait-DVuBRQV0.webp) is stored locally as `madhav.webp`. `src/components/Portrait.tsx` frames the original photographs on a plain background in the browser. Use a new file name or Cloudinary URL when replacing any of these specific photos so the old outline is not applied to the new image. The roster uses the supplied short name Harshraj and the requested order. Contact currently goes to quant_club@dau.ac.in. A registration URL in Settings activates the registration button. Device progress uses local storage and may be cleared by the browser.

## Current work split

The junior owns [one additional probability resource](first-contribution.md) and a phone check. The lead owns all other development, access, accounts, release checks and publishing. The assignments below are future options as experience grows.

## Later training options

Keep one reviewer for changes to credentials, publishing and database permissions. Use a separate branch and PR per task.

| Experience | First task for a teammate | How to verify |
| --- | --- | --- |
| New to development | Check the team page and each contact link on a phone. Prepare one approved session with its title, IST date, speaker, venue, summary, registration link, deck and photo permissions. | Send corrections and confirm that the draft stays private. |
| Familiar with JavaScript | Add a fixture for a real public feed in tests/feeds.mjs and test the parser in dry-run mode. | Run npm run test:data. Unrelated roles should be excluded. |
| Comfortable with SQL and APIs | Own a separate staging Supabase project, apply the migration, test sign-in and the session publishing workflow. | Check one approved editor, one unlisted user, and an anonymous window. A draft and its photos should appear only for the editor. |
| Experienced with backend operations | Connect signed uploads, test imports, configure encrypted backups and restore a copy in isolation. | Review the staging results together before enabling production jobs. |

The lead can own design, content approval, integration review and the production release while the teammate owns a tested slice.

## Connect club accounts

1. Use club-controlled projects and a second trusted maintainer. Put secrets in the hosting provider's secret store or a gitignored `.env.local`. Keep production credentials out of previews, screenshots and chat.
2. In a new Supabase project, apply the SQL in `supabase/migrations` in filename order, then review and run `supabase/seed.sql` once. Keep hosted edits in the editor. The seed skips conflicting keys and will not overwrite settings already in the database. To refresh the seed after an approved local catalog change, run `npm run seed` with UTF-8 output. Use `npm run test:data` to verify it.
3. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY together. Configure the site URL and the exact /admin/callback URL for each trusted environment. In Google Auth Platform create a web client with the site origin and the Supabase callback `https://<project-ref>.supabase.co/auth/v1/callback`. Configure the client ID and secret in Supabase Auth’s Google provider. Keep the secret out of the website and repository. Add each approved email, name and role to admin_users. On first sign-in Google verifies the identity and Supabase creates the Auth account. Check sign-out and denial for an unlisted account. No public member profile grants editor access.
   Enable the optional email form with `ENABLE_EMAIL_LOGIN=true` only after configuring custom SMTP and provisioning the corresponding Auth identities. Test a magic link in the originating browser.
4. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Verify a signed upload in each folder, PDF delivery and gallery access. Keep the upload ID for replacements. Only confirm destruction after reviewing references. Canceled uploads and assets from deleted parent sessions may need manual cleanup in Cloudinary.
5. Set SITE_URL to the final HTTPS origin, rebuild, check /sitemap.xml and /opengraph-image and test shared links. Use separate staging data during review. Get club approval before public deployment. No project, domain or account is provisioned by this repository.

## Quant League

Follow the [league setup guide](quant-league.md) to configure Codeforces, review automatically discovered players, publish a round and enable scheduled standings.

## Optional services

- To run opportunity imports, configure a server-only SUPABASE_SERVICE_ROLE_KEY and matching high-entropy CRON_SECRET on the site and in Actions secrets. The protected Radar and Quant League jobs use the service key. Give Actions the SITE_URL variable and a reviewed RADAR_SOURCES JSON array. Each object needs provider (greenhouse, lever, ashby or rss), board (public board identifier or trusted HTTPS RSS URL), organizer and optional category. Test with `node scripts/sync-radar.mjs --dry-run`. The scheduled job runs Monday and Thursday at 06:00 IST. Review eligibility, location, deadline and the official URL in /admin/radar before approval. Reimports skip a known URL even after rejection.
- Market data is optional. Configure MARKET_QUOTES_URL for an approved HTTPS feed returning a quotes array with symbol, name, numeric price and numeric changePct in percent units. Set MARKET_QUOTES_TOKEN for bearer authentication if required. Enable Market data in /admin/settings. The site refreshes at five-minute intervals and hides unavailable data.
- The health check starts when the Actions SITE_URL variable is set. Unconnected sites return HTTP 503 by design. For weekly exports set BACKUP_DATABASE_URL with SSL required, BACKUP_PUBLIC_KEY to the club’s armored OpenPGP public key and ENABLE_DB_BACKUP to true. Keep the corresponding private key offline. The workflow retains encrypted artifacts for 28 days. Transfer copies to club-controlled private storage. Test decryption and pg_restore against a clean staging database with Supabase roles before relying on backups. The public schema export excludes Auth identities and Cloudinary files.

## Release checks

Run `npm run test:editor` after a production build with no external service variables. The test starts two temporary loopback servers and uses a local Supabase fixture to exercise actual editor forms, not a real account.

Run `npm run lint`, `npm run typecheck`, `npm run test:data`, `npm run build` and `npm test` with the local catalog. Use PLAYWRIGHT_CHANNEL=chromium for Playwright's bundled browser. Confirm the mobile menu, portrait viewer, keyboard navigation, topic search, workbench, saved problems, article math and empty states. On staging test an actual coordinator session, saving settings, media, calendar downloads, imports, rejected records, published content and restore. Track remaining ownership and service access in HANDOVER.md.

## Coordinator setup and daily use

Apply all migrations through 0004_league_discovery.sql in order before using the editor. Apply each missing migration once. An existing database keeps its hosted content. The second migration does not grant anyone new access. Provision the first verified super_admin in the Supabase dashboard. Keep at least two trusted maintainers. New accounts need a verified Auth user as well as the matching allowlist entry. Adding an address in /admin/access does not send an invitation.

| Role | Scope |
| --- | --- |
| Contributor | Create and submit own article drafts |
| Core member | Also create and submit own session, resource and problem drafts |
| Editor or convener | Manage all club content, publish, return drafts, handle imports and restore entries |
| Super admin | All editor actions plus access management for other people |

Open /admin for the review queue and upcoming deadlines. In a writer account, tick Submit for review when saving. This locks the submission. A reviewer opens Review, checks the content, then saves with Published checked to publish or unchecked to return it. For articles, a future Published at time in IST delays visibility until that time. Public pages may refresh up to five minutes later. Only a publisher can attach files.

Use /admin/photos to upload up to 20 pictures for one session. Verify a single photo before a large upload. After a partial failure, retry only the listed names. Add meaningful captions. Detached files used by deleted entries must be kept for recovery. In /admin/activity restore the parent before recovering its photos or reading links. Items with a publication switch return as drafts, announcements return inactive, and opportunities return to review. Roster and roadmap changes are immediately visible. Recovery never overwrites a conflicting identifier. History is separate from backups and tracks changes only after this migration. Assess retained rows and Cloudinary storage during handover.

Visitor analytics are off by default. If approved by the club, enable Web Analytics in the hosting project and set ENABLE_VISITOR_ANALYTICS=true before rebuilding. Use the hosting dashboard to view metrics. No analytics account or tracking has been activated by the local build.

Editorial code samples support fenced Python, C++, SQL, JavaScript and TypeScript using python, cpp, sql, javascript and typescript language tags. Other code stays plain text. The site never executes submitted code.
