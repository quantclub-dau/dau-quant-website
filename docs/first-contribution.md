# Your first Quant Club DAU contribution

Own **one new free probability resource** and a browser check for it. The site works without this addition, so you can learn on a local copy. No cloud accounts or production credentials are needed.

## 1. Choose a reading

Find one set of beginner probability notes on a university or instructor website. Open the notes on your phone. Check that they are free and that the author and title match the source. Pick something that adds to the existing Stat 110 course. Write one sentence explaining which question a student could answer after reading the notes.

## 2. Try the site

Install Node 24. If you received the starter ZIP, extract it into a new folder and open a terminal where you see package.json. If you have the complete project through Git, create a new branch with `git switch -c codex/probability-notes`. Keep your other work separate. Run these commands in the project folder.

```sh
npm ci
npm run dev
```

Open [the resource library](http://localhost:3000/resources). Look for your source first so you do not add it twice.

## 3. Make the small change

In `src/data/catalog.json`, find the `resources` list and copy the structure of the Stat 110 entry. Add a new object for the notes. Give it its own lowercase, hyphenated slug and the real title, author, description and HTTPS link. Set `resource_type` to `notes`, `topic` to `Probability`, `difficulty` to `beginner`, and both `is_free` and `published` to true. Use the source link directly. No PDF upload is needed.

Reload the library, choose Notes under Format, search the title, and check that the link opens the right notes. Repeat at phone width. Stop the dev server with Ctrl+C. Regenerate the database seed and run the checks.

```sh
npm run seed
npm run test:data
npm run typecheck
```

## 4. Hand it in

Share the changed catalog and seed for review with the source URL and one screenshot of the filter result. The lead checks originality, naming and the link before merging. Only the lead adds the approved entry to an existing hosted catalog through the editor. No database changes or deployment are part of your task.

If you want to practise writing a test, use the existing resource filter test in `tests/e2e/smoke.spec.ts` as a guide. Check that the exact title is visible with the Notes filter active. Leave the existing book count assertion in place.
