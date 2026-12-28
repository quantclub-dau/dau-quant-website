# Handover checklist

Complete this every April, before graduating leads step down. The outgoing and incoming teams should do it together. The [README](../README.md) explains how the site works.

## Accounts

For each service, two members of the new team sign in themselves while the old team is still there. Update the recovery email and phone. Remove people who have left only after that works.

- [ ] Club email, quant_club@dau.ac.in, including two-step sign-in and recovery codes.
- [ ] GitHub account `quantclub-dau`, which owns the repository. Give new developers write access.
- [ ] Vercel project `quant-club-dau`.
- [ ] Supabase project, which holds all content, accounts and League results.
- [ ] Google Auth Platform project behind the sign-in button.
- [ ] Cloudinary account for photos and PDFs.
- [ ] Codeforces group and contest account, if the club uses the coding board.
- [ ] Domain registration and renewal date, if the club has its own domain.
- [ ] Google Drive, Discord and social accounts.
- [ ] Club password manager. No account should depend on one person's phone or laptop.

## Backup recovery key

Backups are encrypted. Without this key and its passphrase, nobody can open them.

- [ ] Find `recovery-key.asc` and its passphrase in secure club storage. They must be stored in separate places, not only on one laptop.
- [ ] Download the latest backup from GitHub Actions and restore it in a separate test project. Follow the [recovery steps](operations.md#weekly-exports). Never practise on the live project.

## Website access

- [ ] In Access, add the new team and confirm that at least two new super admins can sign in.
- [ ] Remove admin access for people who have left.
- [ ] Each new developer runs the site locally and merges one small pull request.
- [ ] Replace any secret key that only a leaving member created or holds, then test the feature that uses it.

## Content

- [ ] In Team, move outgoing members to the Alumni group and add the new team with photos and links.
- [ ] Check the contact links in Settings and the text on the Privacy and Terms pages.
- [ ] Remove finished Radar entries and add the next sessions.

## Quant League

- [ ] Pass on the private question files. Name the question setters and the person who checks each round.
- [ ] Finish the old season and agree the next season name.
- [ ] Open one closed round together and look at Results, so the new team knows what is private.
- [ ] If the Codeforces board is in use, replace its keys, test a draft sync and retire the old keys. See the [League guide](quant-league.md#coding-board).

## Final check

- [ ] The [health check](https://quant-club-dau.vercel.app/api/health) says `"ok":true`.
- [ ] Site checks, Check club database and Encrypted weekly database export all have a recent green run in GitHub Actions.
- [ ] The new team has read [known problems](verification.md) and the open issues.
