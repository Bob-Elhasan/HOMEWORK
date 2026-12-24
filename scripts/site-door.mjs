// Makes the door file for the web version at its own address: a fingerprint
// of an access code. The site build puts the fingerprint in the page
// (scripts/build-site.mjs --door), and the page asks for the code.
//
// Usage: node scripts/site-door.mjs <file> [code]
// Without a code it makes one up and prints it once. The code itself is never
// written to a file: give it to the people you invite, and keep it out of the
// repository.
//
// This is a lock on the front door, not a vault. The lessons are in this
// repository for anyone to read. The door stops people who were not invited,
// children first of all, from using the page.
import { pbkdf2Sync, randomBytes, randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const [file, given] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node scripts/site-door.mjs <file> [code]');
  process.exit(1);
}
// Easy to read out and to type on a phone. One spelling each, wherever English is taught.
const WORDS = (
  'amber anchor apple apricot arrow atlas autumn bamboo banana basil basket beacon breeze bridge button cactus camel candle canyon carrot castle cedar cherry ' +
  'cinnamon citrus cloud clover cobalt comet compass copper coral cotton crystal daisy delta desert dolphin dune eagle ember falcon feather fennec fern forest ' +
  'galaxy garden garlic ginger granite harvest hazel honey indigo island ivory jasmine jungle kettle kite ladder lagoon lantern lemon lilac lotus magnet mango ' +
  'maple marble meadow melon mint mirror monsoon mosaic nectar nile nutmeg oasis ocean olive orange orchid otter palm panda papyrus parrot pebble pepper pillow ' +
  'planet pocket pumpkin puzzle pyramid quartz rabbit raven river rocket saffron sailor salmon sesame shadow silver spiral sunset tiger timber tulip tunnel ' +
  'turtle umber valley velvet violet walnut willow window winter yellow zebra zenith zigzag'
).split(' ');
// Four words and a number: far too many to try one by one against the page's slow check.
const made = () => `${[0, 1, 2, 3].map(() => WORDS[randomInt(WORDS.length)]).join('-')}-${randomInt(10, 100)}`;
const code = given ?? made();
// The page tidies what people type the same way: small letters, and anything
// that is not a letter or a number counts as one dash.
const tidy = code
  .toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu, '-')
  .replace(/^-|-$/g, '');
if (tidy.length < 12) {
  console.error('That code is too short to keep anyone out. Use 12 letters and numbers or more, or leave it out and one is made up.');
  process.exit(1);
}
const rounds = 600000;
const salt = randomBytes(16);
const hash = pbkdf2Sync(tidy, salt, rounds, 32, 'sha256').toString('hex');
writeFileSync(file, `${JSON.stringify({ salt: salt.toString('hex'), hash, rounds }, null, 2)}\n`);
console.log(`Wrote ${file}`);
if (!given) console.log(`The code, shown once: ${code}`);
console.log('A link that opens in one tap ends in #code= and then the code. It is as good as the code itself, so share it the same way.');
