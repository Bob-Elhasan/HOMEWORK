# StudyBuddy

The name people see is StudyBuddy (the founder's choice, 24 December 2026). HomeWork is the working name: it stays in this repository's name and in the web address.

An immersive AI tutor for students in grades 2-8. The tutor talks with the child, listens, interrupts when needed, and shows ideas on a whiteboard, with real images and interactive demos. It never hands over answers. It asks, hints, and checks reasoning.

Current status (2026-12-24): **a test build for grown-ups. No child may use it yet.** The app plays 104 lessons: every school system, every grade from 2 to 8, and every subject the app has for them. An AI wrote all of them and no teacher has checked any. Most subjects have one lesson per grade, so most of the year has no lesson yet.

- How lessons and Today work: [`docs/design/lesson-screen.md`](docs/design/lesson-screen.md). Setup, meeting Eko and the quick math check: [`docs/design/meeting-eko.md`](docs/design/meeting-eko.md).
- What must be true before a child uses the app: [the gates in the council's minutes](docs/school/council/2026-12-24-full-mvp-test-build.md#9-the-gates).
- What comes next: [`docs/roadmap.md`](docs/roadmap.md).
- The web version people open with a code, and how Eko listens there: [`docs/design/web-version.md`](docs/design/web-version.md).
- The server part (accounts, backup, lesson sign-off) is built and tested, and not switched on: [`docs/backend/README.md`](docs/backend/README.md).

The team is thirty-one Claude Code agents across product, design, learning, wellbeing, AI, engineering, safety, and partnerships. See [`docs/team/README.md`](docs/team/README.md) for the roster, ownership, and how work flows between them.

The school staff is sixty-one more agents: a principal, five course designers, six heads of department, seven grade heads, and forty-two teachers (one per subject per grade). They meet as an academic council. See [`docs/school/README.md`](docs/school/README.md).

## Stack

- Expo (React Native) + TypeScript, Expo Router
- English-first UI, RTL ready for Arabic lessons
- Supabase (Postgres, Auth, RLS). AI and voice keys live only in Edge Functions.
- Content as versioned, schema-validated JSON under `content/`

## Setup

Requirements: Node 22.18 or newer, and the Expo Go app on a phone, or an Android emulator.

```bash
npm install
npm run start          # Expo dev server
npm run typecheck      # TypeScript, strict
npm run validate:content   # Checks every lesson under content/ (docs/content/lesson-format.md)
npm run test:lesson    # Tests of the app's rules
npm run check:release  # Fails while anything meant only for testing is still in the app
npm run build:preview -- preview.html   # The whole app as one web page, for grown-ups
npm run build:site -- site             # The web version for its own address, where Eko listens inside the page
```

## Test build or children's build

One line decides: `TEST_BUILD` in `src/lib/build.ts`. While it is `true`, the app shows lessons no teacher has signed, says so on screen, and has buttons for testers. When it is `false`, only signed lessons show, and today that is none. `npm run check:release` lists what is still in the way. It reads the code only. It cannot check the people's part of the gates.

- **Signed:** a teacher read that exact version. Changing one word cancels the signature.
- **On hold:** a reviewer vetoed the lesson. It is in no build until that reviewer has read the corrected version. If it changes again, the hold comes back by itself (`src/lesson/held.ts`).
- **Religion:** the drafts wait for a religion teacher of each faith. They are off in the app, and the preview page does not contain them at all.

How to sign a lesson and lift a hold: [`docs/content/lesson-format.md`](docs/content/lesson-format.md#11-signing-a-lesson).

## Content rules

Every lesson under `content/` must:
- cite at least one official outcome per learning objective
- have exactly three hints per question, none of which gives the final answer
- have a rubric and a private `answer_key`
- keep spare questions for the review in `guided.review_questions`, never in `questions`, which the live tutor treats as homework
- use only licensed images, with the license recorded

Lessons with `"status": "published"` also need a `teacher_review` that fits the words they have now.

## Database

Migrations live in `supabase/migrations/`. `0001_init.sql` creates families, parents, and children, with Row Level Security so one family cannot read another's data. `0006_progress_and_safety.sql` adds learning progress and the locked safety queue. `0007_consent_lessons_backup.sql` adds consent, lesson sign-offs, the progress backup, download and erase. None of it is running on a server. `npm run test:family-db` checks who can see what.

## Curriculum catalog

A database of year (grade 2-8), school, system, curriculum, subject, syllabus, and topics for five systems: American, British, IB, Egyptian National, and French.

- Source data: `data/catalog/schools.json` (44 Cairo schools from the International Schools Database American filter) and `data/catalog/curricula/*.json`
- Schema: `supabase/migrations/0002_curriculum_catalog.sql`. The flat table is the view `school_curriculum_topics`, and `curriculum_topics_by_grade` is the same without schools.
- Generated: `supabase/seed/catalog.sql` and CSV exports in `data/catalog/export/`

```bash
npm run build:catalog   # validate data, regenerate seed SQL and CSVs
npm run test:catalog    # load migration + seed into PGlite and check it
```

`npm run build:catalog` also sorts those topics into learning-path order in `data/catalog/paths/`. How paths adapt to a child is a draft design: [`docs/design/learning-paths.md`](docs/design/learning-paths.md).

Each curriculum has a `confidence` value. American, British, and Egyptian National are high, and so are French maths and French language. French science and IB are medium. IB sets strands and objectives, not topics, so real units have to come from each school. Titles are topic headings or our own short summaries, never book text. Not available: the National grade 8 Term 2 religion books (no published link).

## Curricula

- Arabic and Social Studies: Egyptian MOE outcomes (`moe-eg`)
- Math and Science: El Alsson British track (`alsson-uk-national`) and American track (`alsson-us-ccss-ngss`). The scheme of work must be verified with the school before content is published.
