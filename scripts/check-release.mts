// Run before a build that children will use: npm run check:release
// It fails while the app is still a test build, and says what is in the way.
import { CHILDREN, RELIGION_DRAFTS, TEST_BUILD } from '../src/lib/build.ts';
import { HELD } from '../src/lesson/held.ts';
import { isListed, isSigned } from '../src/lesson/tracks.ts';
import { LESSONS } from '../src/lesson/test/all-lessons.ts';

const unsigned = LESSONS.filter((l) => !isSigned(l));
const count = (n: number, thing: string) => `${n} ${thing}${n === 1 ? '' : 's'}`;
const problems: string[] = [];

if (TEST_BUILD) {
  const seen = unsigned.filter((l) => isListed(l));
  const subjects = [...new Set(seen.map((l) => l.subject))].map((s) => `${s} ${seen.filter((l) => l.subject === s).length}`);
  problems.push(
    'TEST_BUILD is true in src/lib/build.ts. A build made now for children would still contain:',
    `  - ${count(seen.length, 'lesson')} that no teacher has signed (${subjects.join(', ')})`,
    '  - the button on the first setup screen that skips setup with a made-up child',
    '  - the class switch at the bottom of Today, which opens any grade, school system and religion choice',
    '  - the button that jumps 2 days ahead',
    '  - the quick math check, whose questions no teacher has read',
    '  - the gallery of whiteboards at /boards, which shows lessons with their answers',
    '  - the notices saying this is a test build',
    'Set TEST_BUILD to false to take all of these out.',
  );
}
if (RELIGION_DRAFTS) problems.push('EXPO_PUBLIC_RELIGION_DRAFTS is 1. Unset it: it is only for a test build for grown-ups.');

const children = LESSONS.filter((l) => isListed(l, CHILDREN));
const held = Object.keys(HELD).length;
const lessons = `Lessons children would see: ${children.length} of ${LESSONS.length}. Not signed by a teacher: ${unsigned.length}. Held by a reviewer: ${held}.`;

if (problems.length > 0) {
  console.error(`NOT READY FOR CHILDREN\n\n${problems.join('\n')}\n\n${lessons}`);
  process.exitCode = 1;
} else {
  console.log(`The test switches are off.\n${lessons}`);
}
console.log('\nThis check reads the code only. It cannot tell whether the helpline numbers were called, a lawyer has answered, or a grown-up lock is on the parents\' page.');
