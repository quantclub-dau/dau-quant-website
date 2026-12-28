# Quant League · Quant Club DAU

The League has two separate parts.

| Part          | Public page      | Coordinator page | Who it ranks                                       |
| ------------- | ---------------- | ---------------- | -------------------------------------------------- |
| Weekly League | `/league`        | `/admin/league`  | DAU students who sign in and answer on the website |
| Coding board  | `/league/coding` | `/admin/coding`  | Entrants of the club's Codeforces contests         |

The coding board is hidden from visitors by default. To bring it back, open Settings, then Quant League, and tick **Show the Codeforces coding board to visitors**. No code change or new release is needed. While it is hidden, `/league/coding` opens the League and the coordinator menu leaves it out, but `/admin/coding` still works by address.

Points never move between the two parts. The two-minute drill at `/league/drill` is practice, and its scores stay in the student's browser.

# Weekly League

## Turn it on

1. In the Supabase SQL editor, run [0005_native_league.sql](../supabase/migrations/0005_native_league.sql) once. It only adds new tables and functions. It does not change existing content, accounts or coordinator access. Until it runs, the site shows an empty League and the coordinator page asks for the migration. Then run [0006_flexible_rounds.sql](../supabase/migrations/0006_flexible_rounds.sql) once. It replaces the function that saves a round and changes no stored data.
2. In Supabase, open Authentication, then URL Configuration, and add `https://<site>/league/callback` to the redirect URLs. Keep the existing `/admin/callback` entry.
3. In Google Auth Platform, open Branding and set the home page, `https://<site>/privacy` and `https://<site>/terms`. Leave the logo empty, because a logo starts a brand review. Then open Audience and choose **Publish app**. While the status is Testing, only listed test users can sign in.
4. Sign in at `/league` with a real `@dau.ac.in` account and choose a name. Then try an account from another domain and check that it is turned away.

The database accepts a player only when their verified email ends in `@dau.ac.in`. Coordinators with another address may play for practice. Every super admin, editor and convener is unranked, because they can open the answers.

## Prepare a round

- Choose **Write a new round**. It suggests the next free week. You can also use **Import questions from a file** to load several drafts at once. Imported rounds start as drafts, one week apart. Check every date before publishing.
- A round holds one to twelve questions, each with a written solution. Give harder questions more points, such as 20, 30 and 50.
- You can start with one question and add more at any time while the round is open. Give students enough days for a late question. They see it when they next load the League. After the round closes, put new questions in the next round.
- Points add up across a season, so a round with more points counts for more. Keep the weekly totals similar if every week should matter equally.
- Answer types are a number (three attempts, worth 100%, 80% and 60%), several correct options (two attempts, 100% and 80%) and one correct option (one attempt). Numbers accept decimals and fractions.
- **Different numbers for each student** takes one version per line, such as `n = 3 -> 7/8`. Write `{{n}}` in the question and solution. Each student always sees the same version.
- Use **Preview question** to see the maths. Ask a second person to solve every question before it opens.
- The **Ready to publish?** list names anything still missing. Click a line to go to it. **Save draft** keeps the round private, and drafts appear under **Coming up** with their own **Publish** button.
- **Publish round** shows the title, points and opening time. Titles, topics and questions stay in the database until the round opens.

## While a round is open and after it closes

- The website never sends an answer or solution to a browser before the round closes.
- After the first student opens a round, you can add questions but not remove them. The type, options and version numbers of existing questions are fixed. You can still correct wording, answers, points and solutions. Correcting an answer regrades everyone. Set points to 0 to cancel a question.
- **Results** lists every attempt and downloads as CSV. The file contains university emails, so keep it private. **Fits another version** marks a wrong answer that is right for a different student's numbers. Treat it as a reason to ask, not as proof.
- Under **Players** you can correct a public name or hide a player from standings.

- After a published round closes, its questions join the problem bank by themselves, usually within five minutes. Questions worth up to 20 points are listed as easy, under 50 as medium and the rest as hard. Problems shows the first version of a question that has different numbers for each student. Corrections carry over. Unpublish a round, such as a trial, to take its questions out. A question with 0 points stays out.

## Season and final

A season is every round with the same season name. Each player's best three quarters of the weekly rounds count, rounded up. Equal points share a place, and time is never compared.

Create the final as a **Supervised final** with a room code and a short window. Read the code out in the room. A student has eight tries to enter it. The highest final score wins, and season points break a tie.

## Question file

```json
{
  "rounds": [
    {
      "title": "Round title",
      "questions": [
        {
          "title": "Question title",
          "topic": "Probability",
          "kind": "number",
          "points": 20,
          "statement_md": "A fair coin is tossed {{n}} times. Find $P(\\text{no heads})$.",
          "answer": "1/8",
          "variants": [
            { "values": { "n": "3" }, "answer": "1/8" },
            { "values": { "n": "4" }, "answer": "1/16" }
          ],
          "solution_md": "Each toss is tails with probability $1/2$."
        }
      ]
    }
  ]
}
```

For `single` and `multi`, add `options` as a list and give `answer` as positions counted from 0, such as `[0, 2]`. Keep real question files in the ignored `private` folder, never in Git.

# Coding board

Editors, conveners and super admins use `/admin/coding`. Students need no website account for this part.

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

Use Node 24. Run `npm run test:data`, `npm run build`, `npm run test:editor`, `npm run test:league` and `npm test` on a checkout without cloud variables. The editor suite uses local identities, a loopback database fixture and an isolated Codeforces test double. `EDITOR_SCREENSHOTS=1` captures clearly named test screenshots. The League suite runs the real migrations in a temporary database with fictional students. The local site shows an empty league until connected. There is no demo login in the production build.
