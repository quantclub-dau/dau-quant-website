# Quant Club DAU operations

## Deployment

The [live website](https://quant-club-dau.vercel.app) uses the existing Mumbai Supabase project. Keep the production credentials in the [Vercel project](https://vercel.com/quant-dau/quant-club-dau/settings/environment-variables). Never put them in a pull request. The current testing deployment uses a no-index header in vercel.json. Remove that header when the club approves public indexing.

For native Git deployments use the [existing project's Git settings](https://vercel.com/quant-dau/quant-club-dau/settings/git). Only grant the Vercel GitHub App access to madhavthesiya/dau-quant-website. Check the GitHub identity is available for linking to the club Vercel account before linking it. Confirm the production branch is main and check the latest deployment's source commit after the first reviewed merge. Never push directly to main. GitHub site checks alone do not deploy the website.

If the GitHub identity already belongs to a different Vercel account, use the optional Site checks deployment job instead. In the main-only club-production GitHub environment set VERCEL_TOKEN to a project-scoped Vercel token and verify VERCEL_ORG_ID and VERCEL_PROJECT_ID. Set the repo variable ENABLE_VERCEL_CI to true only for this option. A push to main must pass all checks first. Leave this flag off when using native Git deployments.

When changing domains, keep the previous hostname working until the new one is verified. Update SITE_URL in Vercel and GitHub, Supabase's site URL and the exact /admin/callback and /league/callback redirects, Google’s authorized JavaScript origin, and the fixed scheduler URL. Keep Google's redirect URI pointed at Supabase Auth.

## League and uploads

The live Supabase Cron job named quant-league checks the schedule every 15 minutes. It skips network calls when there are no eligible rounds. See [the SQL](../supabase/ops/league-schedule.sql) and [competition setup](quant-league.md). The job uses pg_cron, the http extension and the quant_league_schedule Vault entry. Keep the same value in Vercel's production CRON_SECRET. Check recent job results in Supabase Cron and each round's last sync in the editor. An idle job returning zero does not test Codeforces credentials.

Add CF_API_KEY and CF_API_SECRET from the club contest account. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET from the club's Cloudinary dashboard. Use production server variables only. Redeploy, import one real draft round, and test a single approved photo and PDF before publishing.

## Weekly exports

GitHub runs scheduled workflows from the default branch. After merge, manually run Check club database and Encrypted weekly database export and inspect both results. The weekly job runs Sunday at 07:43 IST and keeps encrypted artifacts for 28 days. Copy them to private club storage. Public-schema backups include private coordinator records and drafts. They exclude Supabase Auth, Vault, scheduler state and Cloudinary media.

Keep ENABLE_DB_BACKUP=true and SITE_URL in repository variables. The club-backups environment restricts jobs to main. Its secrets are BACKUP_PGHOST (session pooler), BACKUP_PGUSER (dedicated reader plus project reference), BACKUP_PGPASSWORD and BACKUP_PUBLIC_KEY (armored OpenPGP recipient). Keep the private key and passphrase separately outside GitHub. The reader has SELECT-only policies on the public tables. For any new table, grant the reader SELECT and add a SELECT policy for quant_backup in the hosted project. Check row counts after each schema change.

The first local recovery bundle is in the ignored out/recovery directory. Before clearing local files, transfer recovery-key.asc to secure club storage and save its passphrase separately in a club password manager. The unlock.dpapi file requires the original Windows account. On that account, in a private PowerShell session, recover the passphrase with the following command. Never send the output in chat or put it in source control.

```powershell
[Net.NetworkCredential]::new('', (Get-Content out/recovery/unlock.dpapi | ConvertTo-SecureString)).Password
```

Test recovery in an isolated environment. Import recovery-key.asc using GnuPG, decrypt club.dump.gpg, and check the archive with pg_restore --list. Restore to an empty database with the Supabase roles, auth schema, and a non-login quant_backup role already installed. Use --no-owner and --exit-on-error. Compare table counts and test publication permissions before accepting a restore. Never practice against the live project.
