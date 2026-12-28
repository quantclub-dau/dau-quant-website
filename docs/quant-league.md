# Quant League · Quant Club DAU

Students use `/league`. Editors, conveners and super admins use `/admin/league`. The general practice tracker stays on the student's device and never contributes to competition scores. No player account on the website is required.

## Connect a league

Quant Club DAU uses Supabase Cron and Vault for the live league. Follow the [operations guide](operations.md) for the active schedule. Leave the alternative GitHub schedule off.

1. Set up the club's Supabase Auth and first coordinator using the [launch guide](launch.md). Apply the SQL migrations in order through [0004_league_discovery.sql](../supabase/migrations/0004_league_discovery.sql). Existing installations only need the missing migrations. No changes to the starter catalog or hosted records are needed.
2. Use a club-controlled Codeforces account that can see the group contest standings. Generate credentials in [Codeforces API settings](https://codeforces.com/settings/api). Store `CF_API_KEY` and `CF_API_SECRET` as server environment variables. Never paste them into Git, chat, form fields or browser code. No Programming Club credentials are needed. The server uses [signed API requests](https://codeforces.com/apiHelp) to [contest.standings](https://codeforces.com/apiHelp/methods#contest.standings).
3. For scheduled updates also configure `SUPABASE_SERVICE_ROLE_KEY` and a random high-entropy `CRON_SECRET` on the server. Keep the matching cron secret in Supabase Vault under `quant_league_schedule`. The service role and CF credentials belong on the server only. Redeploy after environment changes.
4. Only if replacing Supabase Cron, disable its job first. The [alternative Actions workflow](../.github/workflows/sync-league.yml) needs the matching CRON_SECRET secret, SITE_URL variable and ENABLE_LEAGUE_SYNC=true. Check the available runner quota before switching.
5. Test with a real, consenting participant before publishing. Verify access as a signed-out visitor, a contributor and a publisher. Keep the first import in draft until the expected times, standings, permitted public names and problem count are confirmed. Never expose private group information without club approval.

## Run a weekly round

- Create one individual ICPC-style problem in a Codeforces Gym or group mashup. Codeforces hosts the statement and judges submissions. The club creates the question and contest on Codeforces. Set a start time and duration of at most seven days. The site allows one start per Monday–Sunday week in India, including drafts.
- Let students know in the Codeforces announcement that their handles and results will be public. Manage group access on Codeforces. Use the full group contest URL to show **Join CF group** on that published week. A Gym link has no group identifier.
- Every successful import or sync discovers all official individual contestants in the returned standings, including unsolved entries. No website signup or handle submission is needed. For older rounds synced before migration 0004, run **Sync now** to include formerly unlisted entrants. Avoid publishing private contests without approval.
- Under **Players**, search by name or handle. Add a public name only with permission. Untick eligibility to hide a player from every round, including future syncs. Restore eligibility to reinstate their results. For a verified rename, wait until both handles have synced. Open the older handle, select **Combine a renamed handle** and enter the current handle. This permanently combines histories, retains the fastest solve in any overlap and preserves hidden status if either handle was hidden. The old handle becomes an alias on later syncs.
- In **Import a contest**, paste the canonical HTTPS link ending in the numeric contest ID, including the group path if applicable. Enter or select a season name. Reuse the exact name across a semester. Changing a round's season moves it between groups. To rename a season, update the label on each round.
- Expand the draft, verify the time in IST and open **Preview standings**. Adjust the title. **Publish round and standings** makes it public after saving. Uncheck it to withdraw the entire round. If the schedule changes after import, withdraw the round, retain the editorial separately, delete and re-import. Deleting a league record is permanent. The general Activity screen logs changes but cannot restore league records.
- Use **Sync now** after a late entry, a judging correction or a missed run. Wait at least three seconds between calls. Sync replaces the snapshot, so repeating it never doubles points. Scheduled jobs refresh opted-in live rounds, check shortly after closing and again after two hours, then check daily for 30 days. Failed or frozen responses retain the previous successful standings. Check the status, correct the cause and retry. A successful API reply with no eligible players can legitimately produce an empty standings list.
- Write the solution in Markdown with dollar-delimited math. Use **Preview editorial**, select **Release editorial after the deadline** and save. The public database response withholds the editorial until the closing time.

## Ranking

Only visible, individual `CONTESTANT` rows count. The importer excludes ghosts, teams, managers, practice, virtual and out-of-competition entries. It selects each participant's earliest accepted time on the one ICPC problem. A solve scores 100 points. Places 1, 2 and 3 add 10, 7 and 5. Equal elapsed seconds share a place and skip the corresponding subsequent places. A solve with no reported time scores 100 without a bonus. An unsolved entry receives zero.

Monthly and overall results sum the selected rounds and use total solves as the tiebreaker. Identical totals and solve counts share a place. The starting month uses India time. Monthly winners appear on completed months with final results. A streak runs through consecutive published rounds in the selection. Missing a closed round resets it. An open round does not break an existing streak until it closes. A player row expands into their round history.

## Local checks

Use Node 24. Run `npm run test:data`, `npm run build`, `npm run test:editor` and `npm test` on a checkout without cloud variables. The editor suite uses local identities, a loopback database fixture and an isolated Codeforces test double. `EDITOR_SCREENSHOTS=1` captures clearly named test screenshots. The local site shows an empty league until connected. There is no demo login in the production build.
