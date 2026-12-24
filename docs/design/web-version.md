# The web version

The same app, built as a small web site of its own, so that it can be shared with a link and Eko can listen. It is a test build for grown-ups: an AI wrote the lessons, no teacher has checked them, and the religion drafts are left out of the file. No child may use it yet.

Last checked: 2026-12-24.

## Three places the app runs

| Where | How Eko listens | Who it is for |
|---|---|---|
| The phone app | On the phone itself, hands-free (`src/voice/recognizer.ts`) | Testers with the Android test app |
| The preview page inside Claude (`npm run build:preview`) | Claude's dictation, one tap per answer, and the sound leaves the device. People outside the founder's Claude account get no microphone there at all, so they tap and type | A quick look |
| The web version at its own address (`npm run build:site`) | Inside the page, on the device, hands-free (`src/voice/recognizer-page.ts`) | People the founder gives the code to |

One line in the build decides which of the two web builds it is: `OWN_ADDRESS` in `src/lib/build.ts`. The words a parent reads about voice differ in each place and are tested (`src/lib/test/words.test.ts`).

## How Eko listens in a web page

1. Eko finishes speaking and the microphone opens by itself.
2. The page notices when the talking stops, from the sound alone (`src/voice/endpoint.ts`), and shuts the microphone.
3. A small speech model turns the sound into words, in a worker beside the page (`scripts/site/ears-worker.js`). The model's files come from the site itself. No sound is sent anywhere and none is kept.
4. The words go through the same answer reader as everywhere else (`src/voice/hear.ts`). Anything unclear is "say it again", never a wrong answer.

The browser's own speech recognition is never used. It can send the sound to the browser's maker.

Eko speaks with the device's own voice (`src/voice/speaker-page.ts`). If the device has no voice for the language, the words stay on the screen for as long as reading them takes.

The speech engine and the pack are about 60 MB together. A visitor fetches them once, after they allow voice and tap "Get the speech pack". The browser keeps them for later visits. They are not in this repository: the site build fetches each file from where its maker publishes it and checks it against a fingerprint (`scripts/site/ears-assets.json`).

## Languages

- **English:** a small pack (Moonshine tiny, MIT licence).
- **Arabic:** a pack of the same family exists and did well in a first test. Its licence is free for testing and for companies under one million US dollars a year, and asks for registration before commercial use. That is the founder's decision, so it is not in the build. Until then Arabic lessons use tapping and typing on the web.
- **French:** no small pack that works was found. Tapping and typing on the web.

## What was measured

All of it in a browser on a cloud computer, with recordings played into the page. Never on a real phone, never with a live microphone, never with a child.

- Sentences and fractions from adults ("three quarters", "I do not know"): right, in about half a second.
- One-word answers ("yes", "seven"), 96 recordings of real people: 79 heard right, 17 got "say it again", none was marked wrong. Children's voices will do worse than this.
- A lesson, hands-free: Eko asks, the microphone opens by itself, the answer is heard, the lesson moves on.
- During all of it the page asked for nothing outside its own site.

## The code at the door

The site asks for a code before the app loads. The page holds only a fingerprint of the code (`scripts/site/door.json`), never the code. A device that typed the right code once is not asked again.

- **A new code:** `node scripts/site-door.mjs scripts/site/door.json`. It prints the code once. Commit the file and publish. Everyone who had the old code is asked again.
- **A link that opens in one tap:** the address, then `#code=` and the code. It is as good as the code itself.
- **What it is not:** a vault. The lessons are in this repository, which anyone can read while it is public. The door keeps people who were not invited, children first of all, from using the page.

Search engines are told to stay away, in the page and in `robots.txt`.

## Publishing it

`.github/workflows/web-version.yml` builds the site and hands it to GitHub's free web hosting, which shows it at `https://<owner>.github.io/<repository>/`. The built files are in no branch of this repository.

- It publishes when something is merged into `main`, and only then. So what is merged is what people with the code see. GitHub refuses to publish from any other branch (tried on 24 December 2026).
- On a work branch it only checks that the site still builds: by hand (Actions, Web version, Run workflow), or when the last commit of a push has `[web]` in its message.
- The owner switches the hosting on once: Settings, Pages, Source, GitHub Actions. Until then the run builds the site, says so, and puts nothing on the web.
- `version.txt` on the site says which commit is live.

To build it by hand: `npm run build:site -- <folder> --base /<repository> --door scripts/site/door.json`. Any plain web host can serve the folder, as long as it answers an unknown address with `404.html`.

Do not put the built site in a branch. GitHub's scanner for leaked passwords takes a line of the open-source speech engine for a key and refuses the push. It is not a key, and the route above does not need a branch.

## Limits

- English listening only. One lone word in six still needs saying twice.
- The child can't talk over Eko.
- A first visit with voice fetches about 60 MB. Wi-Fi is best.
- Nothing is saved to a server. Progress stays in that browser.
- iPhones are untried. Their browser has its own rules for microphones and voices.
