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

Eko speaks with the device's own voice (`src/voice/speaker-page.ts`, and the logic in `src/voice/page-speech.ts`). If the device has no voice for the language, the words stay on the screen for as long as reading them takes.

A visitor's first screen is Eko's introduction (`app/welcome.tsx`, see `meeting-eko.md`). Its first button is also the tap that lets a phone's browser speak at all.

The speech engine and the pack are about 60 MB together. A visitor fetches them once, after they allow voice and tap "Get the speech pack". The browser keeps them for later visits. They are not in this repository: the site build fetches each file from where its maker publishes it and checks it against a fingerprint (`scripts/site/ears-assets.json`).

## When a device cannot do it

The page never leaves someone stuck with a microphone that does nothing. Each of these ends in tapping and typing, and the voice check at the bottom of Today says which one it was.

| What is wrong | What the page does | Where |
|---|---|---|
| The browser is too old for the speech engine, or gives a page no microphone | Never offers the speech pack | `src/voice/page-can.ts` |
| The device will not give the speech engine the room it asks for (it asks for room to grow up to 4 GB) | Finds out before anything big is fetched, by asking for exactly that room and letting it go. Says "Eko can't listen here" and does not ask again for a week | `scripts/site/ears-worker.js`, `scripts/build-site.mjs`, `src/voice/ears-note.ts` |
| The engine takes the whole page down while it works, twice in a row | Stops starting it by itself, so the page can be opened. One more try after a week | `src/voice/ears-note.ts`, `src/voice/page-ears.ts` |
| The microphone opens and no sound arrives | Ends the turn after 5 seconds and shuts the microphone. Twice in a row, and it stops opening it | `src/voice/recognizer-page.ts` |
| The connection drops while the pack is fetched | Offers the button again. Never held against the device | `src/voice/ears-note.ts` |

What the browser keeps about this is one short note per language, in its own storage: whether the engine ran here before, and why not if it could not. Leaving or reloading the page while the engine is busy is not counted.

## iPhones and iPads

Nobody has tried this on a real iPhone. No iPhone and no copy of its browser exist where this was built, so everything below was written from Apple's own notes and bug reports, and tested against stand-ins that behave the way those say. One real try on an iPhone is still needed before it is shown to anyone on one.

What was done for them:

- **Eko's voice starts.** An iPhone lets a page speak only after it has spoken once from inside a tap. The first taps on the page say nothing, quietly, and after that Eko may speak at any time.
- **Eko gets a real voice.** An iPhone's list of English voices starts with joke voices (Albert, Bad News, Bells and so on), and none is marked as the usual one. The page steps around them and prefers a voice of the right country (`src/voice/own-voice.ts`).
- **Lines are not cut off.** Safari does not always say that a line began or ended, above all right after another line was stopped. The page also asks the browser whether it is talking, waits a moment after stopping a line, and never stops anything when nothing is being said.
- **The microphone cannot hang open.** See the table above. The page makes a fresh sound engine for each answer, while the microphone is open, because an iPhone lets sound start then even with no tap just before.
- **Old iPhones go straight to tapping.** Before iOS 16.4 the speech engine cannot run. Between 16.4 and 17 an iPhone is likely to refuse the engine its room, going by bug reports. In both cases nothing is fetched.
- **The home screen.** "Add to Home Screen" gets Eko's face and the name StudyBuddy. It still opens in the browser, with its bars. Opening without the bars was left out on purpose: whether the microphone works that way could not be checked.
- **Small things.** Numbers in a sum are not turned into phone links. Text keeps its size when the phone is turned. The page goes back to its place when the keyboard closes. The code box at the door scrolls on a small phone.

What an iPhone does that the page cannot change:

- **The ring switch.** Set to silent, an iPhone may mute Eko's voice. (Reported by developers, not confirmed by Apple.)
- **It forgets after a week away.** Safari deletes what a site saved after 7 days without a visit. On an iPhone that is the saved child, the progress, the code at the door and the speech pack. A page added to the home screen is spared.
- **It asks about the microphone on each visit**, unless the person sets the site to "Allow" in Safari's own settings for the page.
- **Other browsers on an iPhone** (Chrome, Firefox) are Safari underneath, so all of this holds for them too. A link opened inside another app (Instagram, Facebook) may get no microphone and no voice at all, and then everything is tapped and read.

Sources: [speech needs a tap first](https://bugs.webkit.org/show_bug.cgi?id=223473), [no start or end after a stop](https://bugs.webkit.org/show_bug.cgi?id=238189), [the 7-day rule](https://bugs.webkit.org/show_bug.cgi?id=237350), [room refused to engines of this kind since iOS 16.4](https://bugs.webkit.org/show_bug.cgi?id=255103), [more room in later versions](https://bugs.webkit.org/show_bug.cgi?id=269937).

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
- With stand-ins for an iPhone's rules (24 December 2026): the first tap opens Eko's voice, all seven lines of the introduction are said in English, Arabic and French with a real voice, a microphone that gives no sound shuts itself after 5 seconds, and a device that refuses the engine its room fetches nothing. A stand-in is not an iPhone.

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
- Never tried on a real iPhone or iPad. See "iPhones and iPads" above for what was done blind and what one real try has to confirm.
- While the pack is fetched, the percentage counts the pack and not the engine, so it can sit at 99 for a while on a slow connection.
