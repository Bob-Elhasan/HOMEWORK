# HomeWork

An immersive AI tutor for students in grades 2-8. The tutor talks with the child, listens, interrupts when needed, and shows ideas on a whiteboard, with real images and interactive demos. It never hands over answers. It asks, hints, and checks reasoning.

Current status: **building the MVP.** Ten lessons and a Today screen play in the app ([`docs/design/lesson-screen.md`](docs/design/lesson-screen.md)). Before them, a parent sets it up, the child meets Eko and a short check finds the starting level ([`docs/design/meeting-eko.md`](docs/design/meeting-eko.md)). The full roadmap is in [`docs/roadmap.md`](docs/roadmap.md).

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
```

## Content rules

Every lesson under `content/` must:
- cite at least one official outcome per learning objective
- have exactly three hints per question, none of which gives the final answer
- have a rubric and a private `answer_key`
- keep spare questions for the review in `guided.review_questions`, never in `questions`, which the live tutor treats as homework
- use only licensed images, with the license recorded

Lessons with `"status": "published"` also need `teacher_review` with a reviewer and a date.

## Database

Migrations live in `supabase/migrations/`. `0001_init.sql` creates families, parents, and children, with Row Level Security so one family cannot read another's data. `0006_progress_and_safety.sql` adds learning progress and the locked safety queue. `npm run test:family-db` checks who can see what.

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
