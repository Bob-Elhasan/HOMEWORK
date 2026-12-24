# The backend, in plain words

Status: **built and tested on 2026-12-24. Not switched on. No family's data is on any server.**

The "backend" is the part of StudyBuddy that would run on a server instead of on the phone. Today the app does not need it: lessons are inside the app and progress stays on the phone. This part is for later, when parents can have an account, a backup, and lessons that update without a new app version.

We plan to rent the server from a company called **Supabase**. It gives us a database (organised storage, like a set of locked filing cabinets), sign-in for parents, and backups.

## Why it is safe to have this in the project today

It is closed four times over:

1. **Nothing is deployed.** The files describe a database. No such database exists.
2. **The app has no address for it.** Two settings are missing, and without them the sync code refuses to send anything. No screen uses that code.
3. **No consent wording exists.** Even on a live server, a parent can only agree to wording that was added by hand with the name of the person who approved it. No wording means no consent, and no consent means the database refuses to store a child.
4. **No lesson reviewers exist.** So no lesson on the server can be published.

## What is built

| Part | What it is for |
|---|---|
| **Family wall** | Each family sees only its own rows. The database checks this itself, so a mistake in the app cannot open another family's data. |
| **Child profile** | Nickname, school system, grade, subjects, app language, microphone on or off. Nothing else. |
| **Consent record** | Which wording a parent agreed to, for what, and when. The account is one yes. The progress backup and the voice are a separate yes for each child. |
| **Progress backup** | The same counts and days the phone keeps: hints, wrong tries, solved or not. Never a child's words, never sound, never the time of day. |
| **Lesson library** | Lessons on the server, each one a draft, in review, or published. Families only see published ones. |
| **Lesson sign-offs** | Who approved which version of a lesson, with their name, and when. It cannot be edited or deleted. |
| **Parent's rights** | Download everything held about a child, take back a yes, or erase the child. |
| **Safety queue** | Built earlier. The locked place where a trained person reads a worrying message ([flag review](../safety/flag-review.md)). |

### The rules the database enforces
- **No yes, no storage.** If a parent takes back the yes for the backup, the backup is deleted at once. Taking back the yes for the account erases every child in that family from the server.
- **New wording means asking again.** When you retire a wording, nothing new is stored until the parent agrees to the new one. What was stored before stays readable to them.
- **No lesson reaches a child unread.** A teacher must approve that exact version. Changing one word makes a new version, which is hidden until it is approved again. If any reviewer asks for changes, the lesson disappears from the server's list at once. A phone that already downloaded it keeps its copy until the app checks again.
- **Religion lessons need two people:** a teacher, and a specialist of that same faith.
- **Reviewers sign in with a second step,** such as a code from their phone.

### Three decisions you should know about

**1. The server never learns a child's religion.** Our own rules treat it as sensitive. The database refuses religion as a chosen subject, and refuses progress on religion lessons. Both stay on the phone. The cost: a family that changes phones loses its religion lesson progress and picks the subject again. If you want it backed up, that should be a separate yes, with the lawyer's agreement.

**2. Lesson answers travel to the phone.** Today the phone checks a child's answers by itself, without internet, so it needs the correct answers. A technical person with an account could dig them out of a lesson, exactly as they could from the app today. The app never shows them, and people without an account cannot fetch lessons. Our [ethics checklist](../school/ethics-checklist.md) (N4) says answers should stay on the server, so this is a known exception. It ends when answers are checked on the server, with the live tutor.

**3. Erasing has one exception.** If a safety case about the child is open, it stays open until a trained person has dealt with it, without the child's name or profile. This was decided earlier in the safety rules. The parent is not told that a case exists. Every download carries the same sentence for every family, saying safety records are never included. The lawyer still has to confirm both points.

## What it would cost

**These are estimates.** Prices were read from [Supabase's pricing page](https://supabase.com/pricing) on 2026-12-24 and can change. How much families use the app is our assumption, not a measurement.

| Per month, US dollars | 100 families | 10,000 families |
|---|---|---|
| Supabase Pro plan (includes a $10 credit for the machine) | $25 | $25 |
| Bigger machine | not needed | about $50 more ("Medium", $60, less the $10 credit) |
| Extra storage | none | $0 to about $2 |
| Data sent to phones | inside the plan | inside the plan |
| **Total** | **about $25** | **about $75 to $80** |
| Optional: restore to any minute of the last 7 days | $100 | $100 |

How we got there:
- We assumed 1.5 children per family, and a busy year of 150 lessons per child. We filled a test database with that much: about 0.5 MB per child. That is 75 MB for 100 families and about 7 GB for 10,000. The plan includes 8 GB.
- We assumed 20 backups a month per child, plus 1 MB of lessons. For 10,000 families that is at most about 70 GB sent out a month. The plan includes 250 GB.
- The plan includes 100,000 people signing in each month.
- The machine size for 10,000 families is a judgement. Test it with pretend families before relying on it.

There is a free plan. Don't use it for real families: it has no backups and switches off after a quiet week.

**Not in these numbers, and likely to cost far more:** the safety reviewer and a backup person, teachers and religion specialists, the lawyer and any permits, a service to send sign-in emails (Supabase's own is only for testing), app store fees, and the live AI tutor and its voice.

## What must happen before it is switched on

All of these. None can be skipped.

**A licensed Egyptian lawyer signs off, in writing, on:**
- [ ] The consent wording, in every language we show it, for each of the three purposes.
- [ ] Whether ticking a box in the app counts as the written consent Law 151 of 2020 asks for, and how we check that the person is the parent.
- [ ] **Where the data is kept.** Supabase's [list of locations](https://supabase.com/docs/guides/platform/regions) has none in Egypt, so the data would leave the country. The nearest are in Europe. We understand that this needs its own permit. The location cannot be changed later, so this answer comes first.
- [ ] Whether we need a licence to hold children's data.
- [ ] How long we may or must keep proof of consent. Today, erasing a child also erases the consent for that child.
- [ ] Backups. Supabase keeps 7 days of them, so an erased child stays in a backup for up to a week.
- [ ] The open questions in [flag review](../safety/flag-review.md), including an open safety case after a child is erased.

**People, by name:**
- [ ] A trained safety reviewer and at least one backup, covering the hours children use the app.
- [ ] At least one teacher to approve lessons.
- [ ] An Islamic religion specialist and a Christian religion specialist. Until each has approved lessons, that religion stays hidden.

**Still to build:**
- [ ] Parent sign-in, the consent screen, and the download, take back and erase buttons.
- [ ] The reviewers' screen for lessons. Today they would need a technical person beside them.
- [ ] The safety reviewer's screen, the urgent alert, and the message to parents.
- [ ] Connecting the app to the backup. The app's own erase button must also take back the yes for the backup, or the next backup brings everything back.
- [ ] A security review by someone who did not build this.

**Keys:**
- [ ] Two values go into the app: the server's address and its public key. Both are safe to be seen.
- [ ] One secret key opens everything. It never goes into the app, a message or this project. Keep it in a password manager and give it to as few people as possible.

## Switching it on, later

For the technical person doing it, once every box above is ticked. Try all of it first on a separate practice project with invented families.

1. Create a Supabase project on the Pro plan, in the location the lawyer approved. Turn on second-step sign-in for everyone who can open it.
2. Load the database files in `supabase/migrations/` in number order, then `supabase/seed/catalog.sql`.
3. Run Supabase's built-in security check and fix what it reports.
4. Set up parent sign-in and an email service.
5. Make the lesson file with `node scripts/seed-lessons.mjs lessons.sql`, then load it. Every lesson arrives as a draft.
6. Add the lesson reviewers to `lesson_reviewers`, and the safety reviewers to `safety.reviewers`, each with their real name on file. Have each turn on second-step sign-in.
7. Reviewers read and approve lessons. Publish the approved ones.
8. In the app, set `TEST_BUILD` to `false` (`src/lib/build.ts`) and run `npm run check:release`.
9. Add the lawyer-approved wording to `consent_notices`, with the lawyer's name and the date. **From this moment the database can accept families.**
10. Build the app with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` set. **From this moment the app can reach the server.**
11. Start with a few families who know it is a trial. Test a download, an erase, and restoring a backup before inviting more.

To stop new data at any time, retire the wording: set `retired_at` on it in `consent_notices`. The database stops accepting children and progress at once, and nothing is deleted.

## Where things are

| File | What it is |
|---|---|
| `supabase/migrations/0007_consent_lessons_backup.sql` | Consent, lessons, sign-offs, backup, download and erase |
| `supabase/migrations/0001_init.sql`, `0006_progress_and_safety.sql` | Families and children, progress, the safety queue |
| `scripts/test-family-db.mjs` | The tests, including attempts to break in. Run `npm run test:family-db` |
| `scripts/seed-lessons.mjs` | Turns our lesson files into a file the database can load |
| `src/sync/` | The phone's side: talking to the server, and joining two copies without losing a finished lesson. Run `npm run test:lesson` |

**What the tests cannot show.** They run the real rules in a small copy of the database on one computer. They have not been run on Supabase itself, with real sign-in, or with many people saving at the same moment.
