# Quant Club DAU verification

The starting branch contained the master plan, Spec Kit documents, contribution guidance and issue templates. It had no application, installed project stack, pre-existing backend, screenshot exports or linked Figma file. No original code paths or user edits were removed. The public name and supplied emblem take precedence over the early concept.

## Browser coverage

The [seven-portrait comparison](screenshots/team-portraits.jpg) assembles captures of the production About page preview for each member in roster order. It is a review sheet. The website shows one large portrait alongside the roster. The touch test opens Shane Christian’s portrait, advances to Atharva Dave, checks the name and photo source together and closes the dialog.

The production app ran locally in Chrome. Playwright MCP was already registered with npx and @playwright/mcp@latest. Browser work included theme changes, figure controls, resampling, the order ladder, puzzle submission, Ctrl+K navigation, mobile navigation, filters, role tracks and math solutions.

The Playwright suite checks eleven paths at 320, 390, 768, 1280 and 1440 pixels. It checks horizontal overflow, failing responses, page and console errors, keyboard flow, reduced motion, theme storage, filters, calendar and search responses, all 30 problem links, three notes, the seven portrait sources and their clipping, device progress, touch input, missing articles and sessions, signed-out redirects and the upload guard. Axe checks WCAG A and AA rules on those eleven paths. These checks do not establish full WCAG conformance.

Screenshots are in [docs/screenshots](screenshots). They include the [full desktop homepage](screenshots/quant-home-desktop.jpg), [full phone homepage](screenshots/quant-home-mobile.jpg), [light theme](screenshots/quant-cover.jpg), [workbench](screenshots/quant-workbench.jpg), [resource library](screenshots/quant-resources.jpg), [tablet roadmap](screenshots/quant-roadmaps.jpg), [small-screen filters](screenshots/quant-problems-small.jpg) and [expanded solution](screenshots/quant-solution.jpg).

Current captures include the [team at 1280px](screenshots/club-team-laptop.jpg), [mobile roster](screenshots/club-team-mobile.jpg), [practice at 768px](screenshots/practice-tablet.jpg), [compact filters at 320px](screenshots/practice-compact.jpg) and [home at 1440px](screenshots/club-home-desktop.jpg). The seven local source photos total 893,187 bytes. See [Madhav on desktop](screenshots/club-team-madhav.jpg) and [the mobile portrait viewer](screenshots/club-team-mobile-detail.jpg).

## Earlier local Lighthouse results

| Route | Profile | Performance | Accessibility | LCP | Blocking time | Layout shift |
|---|---|---:|---:|---:|---:|---:|
| / | Mobile | 80 | 100 | 1.1 s | 850 ms | 0 |
| / | Desktop | 83 | 100 | 0.3 s | 390 ms | 0 |
| /problems | Mobile | 71 | 100 | 2.9 s | 1,220 ms | 0 |
| /problems | Desktop | 92 | 100 | 0.4 s | 230 ms | 0 |

Lighthouse 13.9.1 ran against local production builds. The problem bank was measured before the homepage-only optimization. The homepage uses CSS for transitions and computes the mesh in batches. This reduced Next.js first-load JS from 152 to 112 kB. Scores are diagnostic. Profile main-thread work on the hosted build and a representative phone before launch. Local lab results are machine-dependent.

## Data and deployment

The production build, lint and type checks passed. All 13 Playwright tests passed across public content, keyboard navigation, storage, touch, accessibility and access boundaries. Manual browser inspection showed warnings about prefetched CSS on long-open tabs. There were no console errors or failed responses in the five-width smoke tests.

The isolated PostgreSQL tests applied the schema and seed twice and verified 30 exercises, three notes and seven members. Hiding a problem reduced the public count to 29. Anonymous writes and allowlist reads were denied. An approved editor could publish an imported item. The feed parser tests covered four formats. The separate loopback test exercised the production application with fixture Auth and REST responses. It verified the import guard, duplicate protection, pending review, approval, contact edits, math preview, IST conversion and draft session creation.

No real login, Cloudinary account, scheduled job, live quote provider, published event, hosted database or public deployment was used. Refer to the [launch checklist](launch.md) for staging responsibilities.

## Current About page measurements

Lighthouse 13.9.1 ran on the local production build. The first mobile trace attributed most main-thread time to script evaluation and layout, including a long task in the shared Next.js chunk. Results varied with machine load. Check on a physical phone and the deployed origin before drawing performance conclusions.

| Profile | Performance | Accessibility | LCP | Blocking time | Layout shift |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop | 97 | 100 | 0.3 s | 150 ms | 0 |
| Mobile | 72 | 100 | 1.0 s | 1,900 ms | 0 |
| Mobile repeat | 93 | 100 | 1.0 s | 330 ms | 0 |

All eight resource destinations opened in the browser or responded successfully over HTTP. Harvard Stat 110 required a browser check. Both competition sites, DAU student life and Instagram responded. LinkedIn required sign-in to see posts. No social account was accessed. The four workflow files parsed as YAML and still need live execution on club infrastructure.

## Coordinator workflows

The isolated PostgreSQL run applies the migrations in sequence and the generated seed twice. It checks matching verified identities, private drafts, review locks, role changes, a returned reading, loss of access, article scheduling, restoration as a draft, blocked duplicate restoration and publishing restrictions. The feed test also passed.

The production editor ran in a local Chrome session with test identities. It checked the review queue, membership changes, site settings, opportunity approval, session drafts, math previews and contributor submission through editor publication. Two simulated uploads attached to the intended session in order. The [laptop dashboard](screenshots/admin-overview.jpg) and [phone dashboard](screenshots/admin-phone.jpg) show test data only.

These checks did not send real sign-in links, create accounts or contact Cloudinary. Follow the [launch guide](launch.md) to check access, authenticated uploads, scheduled jobs, backups and restoration on club-controlled infrastructure before publishing. Review the real content and photo permissions first. The [first contribution](first-contribution.md) can be reviewed independently of launch.

The coordinator pass cleared lint, TypeScript, production build, both data tests, the editor integration test and all 14 Playwright tests in Chrome. First-load JavaScript reported by Next.js was 113 kB on the homepage, 106 kB on roadmaps and 140 kB for the authenticated editor. No new Lighthouse run was used for this pass.

The [mobile](screenshots/tracks-390.jpg), [tablet](screenshots/tracks-768.jpg), [laptop](screenshots/tracks-1280.jpg) and [desktop](screenshots/tracks-1440.jpg) comparisons use actual roadmap steps. Following a link opens the [selected track](screenshots/developer-track.jpg). The records article renders its Python check in [dark](screenshots/article-code.jpg) and [light](screenshots/article-code-phone.jpg) themes.

## Quant League

The final production route uses 113 kB first-load JS, down from 139 kB after separating server validation from browser scoring. The editor test imports two test-only Codeforces contests and discovers five individual contestants. It checks that a sixth arrives on a scheduled refresh while a hidden player stays hidden. It also covers draft review, publication, manual sync, keyboard and touch interaction, round selection, solution visibility, joint monthly winners and a two-round streak. The migration tests verify atomic imports, case-insensitive matching, hidden players, aliases and rollback. The fixture intercepts only the editor test server’s Codeforces requests. The API double never appears in the application or production configuration.

Local test screenshots show the [weekly results](screenshots/league-weekly-test.jpg), [desktop](screenshots/league-test-1440.jpg), [tablet](screenshots/league-test-768.jpg), [phone](screenshots/league-test-390.jpg) and [admin controls](screenshots/league-admin-test.jpg). All player names, scores and contest IDs in these examples are fixtures. The unconnected public page shows no scores.

No live group, real account, hosted database, deployment or Actions job was used. Check real Codeforces authorization, actual response shape, production scheduling and hosting limits as described in the [league guide](quant-league.md).

The earlier empty-league build scored 99 desktop and 87 mobile for performance, and 100 on both accessibility profiles in Lighthouse. LCP was 0.3 s and 0.9 s respectively. Total blocking time was 100 ms and 520 ms with no measured layout shift. The mobile trace attributed main-thread work to the route and shared scripts. These are local diagnostic measurements before the bundle reduction. Test a populated league again on the deployment.

An initial concurrent test exposed a shared Next.js page cache between test services. The editor server now owns a temporary copy of the compiled app. A comparison before and after the integration run confirmed that the public build homepage stayed unchanged. Period filters operate on the browser snapshot. Switching four times and going back generated zero additional standings requests in Playwright. Editorial requests recheck publication on the server.
The final league run passed lint, type checking, production build, six data tests, the editor integration suite and all 15 browser tests including automated accessibility checks on 12 routes.

## Interface refresh

Captures from the refreshed local build show the [desktop homepage](screenshots/refresh-home-desktop.jpg), [phone homepage in light mode](screenshots/refresh-home-phone.jpg), [problem list](screenshots/refresh-problems.jpg) and [coordinator editor](screenshots/refresh-editor.jpg). The editor capture uses test identities. Earlier captures in this file show the previous interface.

Lint, type checking, the production build, six data tests, the editor integration test and all 19 browser tests pass. The browser tests cover 12 public routes at five widths and automated WCAG A and AA checks. New tests cover turning the surface, comparing the simulation with the theory, choosing a topic, page address suggestions and unsaved changes. First-load JavaScript is 114 kB on the homepage and 148 kB in the coordinator area.

With a processor slowed four times in a phone viewport, the homepage painted its largest element after 0.5 to 2.1 seconds over three local runs. The slowest was the first run in a new browser. No network delay was simulated and Lighthouse was not run.

These checks did not use the hosted database, a real sign-in or a deployed preview.

## Weekly League

The [League](screenshots/quant-league-desktop.jpg), [phone view](screenshots/quant-league-mobile.jpg), [question page](screenshots/quant-league-question.jpg) and [round editor](screenshots/quant-league-editor.jpg) captures use a fictional season from the test database.

Database tests run each League function as a visitor, student, other-domain account and coordinator. The League browser suite uses the built site and the same SQL. It covers sign-in, import, publishing, a keyboard round, a touch answer, results, CSV download, closing, the final and the drill. It checks axe rules in both themes and overflow at 320, 768 and 1440 pixels.

Sign-in is tested with a local stand-in for Supabase Auth. The hosted database, a real Google account and a real round have not been tested.

The final run passed lint, type checking, the production build, 26 data tests, the League and editor suites, and 19 browser tests. First-load JavaScript is about 111 kB on the League page and 115 kB on a round.

Repeated runs of the name form exposed a stall that a single run usually missed. The route had a `loading.tsx`, and React sometimes never displayed the refreshed page behind it. Without that file, 90 of 90 repeated runs finished. Keep it out until the framework is upgraded and the repeat test passes again.

## Coordinator area rebuild

The editor suite publishes and withdraws a session, clicks a whole row, presses Back with unsaved work and fixes a field inside a closed block. Every coordinator page was loaded at 320, 390, 768 and 1024 pixels without sideways scrolling. All of this used local fixtures, not the hosted database.

Closing a form with `pushState` and then calling `router.refresh()` left the old list on screen in 10 of 209 repeated saves. One `router.push` to the list replaced both steps, and 285 of 285 saves then showed the new entry. Keep it as one navigation.

About one coordinator page load in a hundred logs React error 418 under heavy parallel load. The previous release does the same, so it did not start here. React redraws the page and recovers. The cause is still unknown.

## Public journeys

Eleven public pages were loaded in the dark theme at 320, 390, 768 and 1440 pixels, and in the light theme at 390 and 1440, without sideways scrolling. The homepage, League, a problem and a missing page passed the axe rules. The browser suite now checks that the answer box comes before the hint on a phone, that a correct answer saves progress and leads on, and that a missing page keeps the menu.

React error 418 also appeared once on a public problem page in 88 loads, so it is not limited to the coordinator area.
