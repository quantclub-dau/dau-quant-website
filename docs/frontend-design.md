# Quant Club DAU interface

Two sketches considered for the existing route plan

    A  [ticker] [nav]          B  [mark / links / actions]
       [copy | small tabs]        [headline | plotted field]
       [four panel grid]          [discipline band]
                                  [wide experiment / controls]

B gives a new visitor a clear path into learning. It also gives a returning student a full chart to inspect. A depends on active announcements and metrics the club has yet to provide. Preserve the original three verbs, blueprint, stochastic experiment and scope. Replace the rotating copy and generic quadrants with a plotted distribution and a compact index of real destinations.

The club’s interwoven Q sets the colors. Use midnight #080f17, slate #0e1721, chalk #f4f7f9, fog #a9b7c4, bright teal #53e2cc and cyan #66ccec. Light mode restores the emblem’s navy #0b2347 and teal #00857e on warm white. Inter handles display, body and navigation. JetBrains Mono marks chart text and data. A 4px rhythm, a centered 1280px measure and a two-column hero give way to stacked content on phones. Use slim rules, small radii and stroke icons. Reserve shadows for overlays. Changes of state take about 160ms and respect reduced motion. No continuous autoplay.

Use local course materials for a credential-free build. Connected installations read the same public table shapes from Supabase. Hide absent club records. Do not substitute mock data for a failed live connection.

## Return visits
First task for a returning student is to pick up an exercise. One option was a new dashboard above the homepage hero, pushing the math surface out of view. Chosen composition keeps the figure and places a thin progress line above problem filters with inline bookmarks and solved states. Only the problem page holds the answer input. For coordinators, settings sit in the existing editor column with named fields and a single save action per group.

A problem page follows the order of solving: statement, answer box, hint, solution, related problems. Wide screens place the answer beside the statement, but the markup keeps that order for phones and keyboards. A correct answer marks the problem solved and links to the next one, so nobody has to go back to the list.

Phones show each roadmap as a list only. The branching map repeats the same steps and needs width to read. A wrong address keeps the site menu and lists four places to go.

## Roster photography

The team page uses the original photographs with individual browser clipping paths. The full portrait and circular thumbnail share the same silhouette. A plain blue-grey background keeps the members visible in both themes. The local sources live in `public/team`. A built-in ImageGen extraction trial for Vedant changed facial details, so the site uses no generated faces.

The trial used this prompt.

> Background extraction for website portrait. Image 1 is the edit target. Keep just the actual photographed person, extracting their existing pixels as a clean cutout. Remove the entire backdrop and any poster, type, logos, shapes, branding, scenery and borders. True transparent background. Preserve the EXACT identity, real skin texture, expression, face proportions, hair, eyewear if present, pose, lighting and all clothing exactly as supplied. No retouching, redrawing or beautification, no added elements, no generated body parts. Crop to an upright centered head and shoulders portrait with the full hair and some space above it and the upper chest meeting the bottom edge, 4:5 format.

## Coordinator workflows
A coordinator opens this area about once a week, so they never learn a complex tool. They want to put one thing on the site and be sure that students can see it. Every screen therefore answers two questions: what do you want to do, and can students see this? The home page is a list of tasks, followed by work that is not on the site yet. Totals are left out because nobody acts on them. Use the existing mint ink, dark and light surfaces, hairlines and monospaced dates. Public visitors compare the first assignment in each track before starting. Keep the math hero and tuck real counts into the study guide.

## Weekly League
A student arrives to answer this week's questions. The first screen therefore holds the live round, its topics, points and closing time, with one button. The memorable element is the season chart. Each player is one path of cumulative points, drawn like the random walks on the homepage. The leader and the signed-in student carry colour, and hovering a row picks out its path. A table with the same totals follows.

The question page gives the statement the largest type and keeps attempts, their value and the confidence choice beside the answer. The last attempt asks for confirmation. Puzzle sites and mental maths apps informed the pace of one question at a time with immediate feedback. Speed belongs only to the drill, because places never depend on time.

Someone without a player name gets three steps and the rules before the standings, because a table of strangers does not explain how to join. Players see the rules lower down.

## Coding board
Students need the current problem first and a way to check scores after solving. A podium sketch put three names above the action and left a hole on an empty week. A second sketch pairs the league title with the scoring curve at 1440px and stacks them at 390px. Use that composition with a round strip and a compact standings ledger. Keep the club type, mint on navy, warm light theme, tabular digits and hairlines. Animate the actual bonus steps and row transitions only when motion is welcome. Never fill an empty leaderboard with sample competitors.

## Visual refinement

For students deciding what to try first, the homepage keeps the interactive surface beside the introduction at 1440px and places it after the two links at 390px. A static strip of subject names occupied the first slot after the introduction. That slot now answers "what is on this week?" with two links side by side: the League round and the weekly problem. They stack on phones, League first. Admin-edited subjects appear in the study index. The workbench uses text tabs and a rule to leave the charts more room.

The mesh draws along the sampled rows for up to 720 ms. A new set of paths is revealed along the time axis, and depth bars grow from the bid and ask columns. Motion finishes once and respects reduced motion. The podium retains place colours without decorative background waves.

## Interface refresh

Students described the site as too plain. A darker palette with glows and larger cards would have added decoration without saying more about the club. The chosen direction puts computed mathematics where the interface had empty space or repeated text.

- `Figure.tsx` draws one diagram for each problem topic, beside its formula in the homepage atlas and again in the problem list. New topics fall back to a normal curve. The figures come from the maths they illustrate, so change the calculation and not the path data.
- The hero surface turns by dragging or with its slider. Hovering reads a value from the function shown beside it.
- The workbench samples 400 paths and compares their final values with the theoretical density. Changing the volatility keeps the same random sample.
- The roadmap is one shared trunk with three branches. It stacks into four vertical lists on small screens.
- A problem page keeps the answer, progress and related problems beside the statement on wide screens.

Gold (`--gold`) has two jobs. It marks the weekly problem, and it marks theory or pending states against observed ones. `--lift` belongs to the workbench, the answer panel and overlays. Three bars show difficulty together with the word.

Coordinators get a short side menu, tabs for pages that belong together and a link to the public page. Use the same words everywhere: Draft, Needs review, Scheduled, On the site, Off the site, Publish and Take off the site. Name fields and layouts in `src/app/admin/entries.ts`, never with database names. The save bar holds Save draft and Publish, or Save changes and Take off the site. Keep the plain save first in the markup, because Enter presses the first button. Delete stays in the form, away from Save.

The editor places writing on the left and short settings on the right, with a save bar that stays in view. It suggests a page address from the title, keeps an open preview current and asks before discarding changes.

Put a value shown inside a `<label>` in a `<span>`. An `<output>` takes the label away from its slider.
