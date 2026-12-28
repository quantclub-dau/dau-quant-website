# Quant Club DAU website

The website of Quant Club DAU at Dhirubhai Ambani University, Gandhinagar. Students use it to play the weekly Quant League, practise problems and follow learning roadmaps. The club runs it from an admin area, so most updates need no code.

This page is for whoever looks after the site next.

| What                 | Where                                                                          |
| -------------------- | ------------------------------------------------------------------------------ |
| Live site            | https://quant-club-dau.vercel.app                                              |
| Admin area           | https://quant-club-dau.vercel.app/admin                                        |
| Code                 | https://github.com/quantclub-dau/dau-quant-website                             |
| Hosting              | [Vercel project](https://vercel.com/quant-dau/quant-club-dau)                  |
| Database and sign-in | The club's project in the [Supabase dashboard](https://supabase.com/dashboard) |
| Club email           | quant_club@dau.ac.in                                                           |

**Start here**

- You add content or run the League: read [Update the site without code](#update-the-site-without-code).
- You write code: read [Run it on your computer](#run-it-on-your-computer) and [Change the code](#change-the-code).
- You are taking over the club: read [Look after the site](#look-after-the-site), then work through the [handover checklist](docs/HANDOVER.md) with the outgoing team.

## Update the site without code

Open `/admin` and sign in with the Google account that was given access.

| To do this                                       | Open                       |
| ------------------------------------------------ | -------------------------- |
| Write or publish a League round, see results     | Quant League               |
| Add a practice problem                           | Problems                   |
| Change the problem of the week                   | Problems                   |
| Add a workshop or talk, then its photos          | Sessions                   |
| Write an article                                 | Research                   |
| Share a contest or internship                    | Radar                      |
| Add a book, course or roadmap step               | Resources                  |
| Show a notice above every page                   | Announcements              |
| Update members, roles and photos                 | Team                       |
| Change homepage text, contact links and switches | Settings                   |
| See who changed what, or restore a deleted entry | History                    |
| Give or remove admin access                      | Access (super admins only) |

Good to know:

- **Save draft** keeps an entry private. **Publish** puts it on the site. **Take off the site** hides it without deleting it.
- Team members, photos, roadmap steps and step readings have no drafts. They appear as soon as you save.
- A change can take up to five minutes to show.
- Write maths between dollar signs, such as `$x^2$`.
- The problem of the week does not change by itself. Untick **Problem of the week** on the old problem and save, then tick it on the new one.

### Run a League week

1. Choose **Write a new round** in Quant League. Set the opening and closing times and add at least one question with its answer and solution.
2. Ask a second person to solve every question.
3. Clear the **Ready to publish?** list, then choose **Publish round**. Students see the questions only when the round opens.
4. After it closes, standings and solutions appear, and the questions join the Problems page.

Use the same season name for a whole semester. The [League guide](docs/quant-league.md) covers scoring, corrections, the final and importing questions from a file.

### Admin roles

| Role               | Can do                                                                  |
| ------------------ | ----------------------------------------------------------------------- |
| Contributor        | Write articles and submit them for review                               |
| Core member        | Also write problems, sessions and resources, and submit them for review |
| Editor or convener | Publish and manage all content and the League                           |
| Super admin        | Everything above, and manage access                                     |

Editors, conveners and super admins can see League answers, so they are never ranked. To add someone, a super admin enters their Google account email in Access. No email is sent, so tell them to open `/admin`. Always keep at least two super admins.

## Run it on your computer

You need [Git](https://git-scm.com) and [Node.js 24](https://nodejs.org).

```sh
git clone https://github.com/quantclub-dau/dau-quant-website.git
cd dau-quant-website
npm ci
npm run dev
```

Open http://localhost:3000. You need no accounts or keys. Without them the site shows the starter content in `src/data/catalog.json`, the League is empty and nobody can sign in to the admin area.

The live site reads its content from Supabase. **Editing `catalog.json` does not change the live site.** Use the admin area for that.

To connect your copy to a database, use a separate test project in Supabase, never the live one. Copy `.env.example` to `.env.local` and follow the [setup guide](docs/launch.md#connect-club-accounts).

## Change the code

1. Update `main` and start a branch: `git switch main`, `git pull`, `git switch -c fix/short-name`.
2. Make one small change and look at it on a phone and a laptop width, in the dark and light themes.
3. Run the checks below.
4. Push the branch and open a pull request. Vercel adds a preview link to it.
5. Merge only when **Site checks** is green and someone else has looked at it.
6. Merging to `main` releases the live site within a few minutes. Open the site and check your change.

GitHub does not currently stop a push to `main` or a merge with failed checks. Follow these steps every time.

| Command               | Checks                                              |
| --------------------- | --------------------------------------------------- |
| `npm run lint`        | Code style and common mistakes                      |
| `npm run typecheck`   | TypeScript                                          |
| `npm run test:data`   | Database rules, scoring and imports                 |
| `npm run build`       | The production build. Run it before the three below |
| `npm run test:editor` | The admin area                                      |
| `npm run test:league` | A full League season                                |
| `npm test`            | Public pages, phone sizes and accessibility         |

Run them without a `.env.local` file. The browser tests use Google Chrome. If you don't have it, run `npx playwright install chromium` and set the `PLAYWRIGHT_CHANNEL` environment variable to `chromium`. The tests use fictional data and never touch the live database.

New to coding? Start with [your first contribution](docs/first-contribution.md).

### Where things are

| Path                  | Contents                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------- |
| `src/app/(public)`    | Public pages, one folder per page                                                                 |
| `src/app/admin`       | Admin area. `sections.ts` holds the menu and roles, `entries.ts` the form layouts and field names |
| `src/app/api`         | Search, calendar, uploads, health check and scheduled jobs                                        |
| `src/components`      | Shared parts such as the menu, figures and answer box                                             |
| `src/lib`             | Reading data, checking input and scoring                                                          |
| `src/app/globals.css` | Colours, type and spacing for both themes                                                         |
| `supabase/migrations` | Database changes, in order                                                                        |
| `tests`               | Automated tests                                                                                   |
| `.github/workflows`   | Checks, backups and scheduled jobs                                                                |

The site uses Next.js, TypeScript, Tailwind CSS, KaTeX and Supabase. Read [AGENTS.md](AGENTS.md) and the [design notes](docs/frontend-design.md) before changing how it looks.

### Change the database

1. Add a new numbered file in `supabase/migrations`. Never edit one that has already run.
2. Add or update tests in `tests/database.mjs` or `tests/quant.mjs`, and run `npm run test:data`.
3. After review, run the new file once in the SQL editor of the live Supabase project. Do this before merging code that needs it. Merging does not run it for you.
4. For a new table, turn on row level security and let the backup account read it. See the [operations guide](docs/operations.md#weekly-exports).

## Look after the site

### Accounts and services

| Service                | Used for                                 | If it stops                    |
| ---------------------- | ---------------------------------------- | ------------------------------ |
| GitHub `quantclub-dau` | Code, checks and backups                 | No releases or backups         |
| Vercel                 | Hosting and secret keys                  | The site goes offline          |
| Supabase               | Content, accounts, League results        | Content and sign-in fail       |
| Google Auth Platform   | The Google sign-in button                | Nobody can sign in             |
| Cloudinary             | Uploaded photos and PDFs                 | Uploaded files disappear       |
| Codeforces             | Optional coding board, hidden by default | Only that board stops updating |

Every service should belong to a club account with two current members who can open it. Keep passwords in the club's password manager. Never put them in this repository, which is public.

### Regular checks

| When                          | Do this                                                                                                                                                                                                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every week                    | Publish the next League round, change the problem of the week, and check that Radar deadlines are still open                                                                                                                                                            |
| Every month                   | Open [Actions](https://github.com/quantclub-dau/dau-quant-website/actions). **Check club database** and **Encrypted weekly database export** should have recent green runs. Download the newest backup to private club storage, because GitHub deletes it after 28 days |
| Every semester                | Start a new League season name, remove access for people who have left, and update packages on a branch with `npm update` followed by every check                                                                                                                       |
| Before and after a long break | Check that both scheduled jobs are still turned on. GitHub turns them off after 60 days without activity in the repository. Without the database check, a free Supabase project can be paused                                                                           |
| Every April                   | Complete the [handover checklist](docs/HANDOVER.md)                                                                                                                                                                                                                     |

### When something breaks

| Problem                                        | Try this                                                                                                                                                                                                                                                                    |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content is missing or sign-in fails everywhere | Open [the health check](https://quant-club-dau.vercel.app/api/health). It should say `"ok":true`. If not, open Supabase and restore the project if it is paused                                                                                                             |
| One person can't open the admin area           | Check that their exact Google email is listed in Access                                                                                                                                                                                                                     |
| A student can't join the League                | They must use their `@dau.ac.in` Google account                                                                                                                                                                                                                             |
| Nobody can sign in after a domain change       | Follow the domain steps in the [operations guide](docs/operations.md#deployment)                                                                                                                                                                                            |
| An edit isn't showing                          | Check that it says it is on the site, wait five minutes and reload                                                                                                                                                                                                          |
| A merge doesn't reach the live site            | Each pull request should show a **Vercel** check. If it is missing, for example after the repository moves to another account, reconnect it in the [Vercel Git settings](https://vercel.com/quant-dau/quant-club-dau/settings/git). The next merge then releases everything |
| A release broke the site                       | Use **Revert** on the merged pull request in GitHub, then merge the new one. If it can't wait, roll back in Vercel under Deployments. After a Vercel rollback, new merges stay off the live site until you undo the rollback there                                          |
| Photos won't upload                            | Check the three Cloudinary keys in Vercel and the free storage in Cloudinary                                                                                                                                                                                                |
| An entry was deleted by mistake                | Open History and restore it                                                                                                                                                                                                                                                 |
| A secret key was shared by mistake             | Replace it in that service straight away, update it in Vercel or GitHub, and redeploy. Deleting the message is not enough                                                                                                                                                   |

### Rules that protect students

- Never publish student emails or IDs. League result downloads contain them, so keep those files private.
- Keep unused League questions and answers out of Git. The `private` folder is ignored for this purpose.
- Never test on the live database, and never delete rows there by hand. Use the admin area.
- Update the Privacy and Terms pages when sign-in, stored data or backups change.

## More guides

| Guide                                                                        | Use it for                                          |
| ---------------------------------------------------------------------------- | --------------------------------------------------- |
| [Quant League](docs/quant-league.md)                                         | Rounds, scoring, the final and the Codeforces board |
| [Setup and accounts](docs/launch.md)                                         | Connecting services from the beginning              |
| [Operations](docs/operations.md)                                             | Deployment, scheduled jobs, backups and recovery    |
| [Handover](docs/HANDOVER.md)                                                 | Passing the site to the next team                   |
| [Contributing](docs/CONTRIBUTING.md)                                         | Branches, reviews and content standards             |
| [Design notes](docs/frontend-design.md)                                      | Why pages look and behave as they do                |
| [Verification](docs/verification.md)                                         | What was tested, and known problems                 |
| [Specification](specs/001-dau-quant-platform/spec.md) and [PLAN.md](PLAN.md) | Agreed behaviour and the original plan              |
