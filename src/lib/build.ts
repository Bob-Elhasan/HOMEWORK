// What kind of build this is. One place to look, and one line to change.

/**
 * True while this is a test build for grown-ups. Everything that exists only
 * for testing hangs on it: lessons no teacher has signed, "skip setup", the
 * class switch, "jump 2 days ahead", the board gallery, the quick math check
 * (its questions are unread drafts too) and the test notices.
 *
 * A build that children use must set this to false. `npm run check:release`
 * fails until it is.
 */
export const TEST_BUILD: boolean = true;

/**
 * Shows the religion drafts, in a test build only. Off unless the build is made
 * with EXPO_PUBLIC_RELIGION_DRAFTS=1 (Expo writes the value into the app).
 */
export const RELIGION_DRAFTS: boolean = process.env.EXPO_PUBLIC_RELIGION_DRAFTS === '1';

/**
 * Where the web version lives. Inside Claude, as a preview page, it borrows
 * Claude's dictation and Claude's voice, so sound and words leave the device.
 * At its own web address (built with EXPO_PUBLIC_WEB_HOME=own, see
 * scripts/build-site.mjs) the page listens by itself on the device and speaks
 * with the device's own voice. Means nothing on a phone.
 */
export const OWN_ADDRESS: boolean = process.env.EXPO_PUBLIC_WEB_HOME === 'own';

/** The quick math check asks questions no teacher has read. Once one has, this can stand on its own. */
export const QUICK_CHECK: boolean = TEST_BUILD;

/** The two switches together, so a test can ask about another build than this one. */
export interface Build {
  test: boolean;
  religionDrafts: boolean;
}
export const THIS_BUILD: Build = { test: TEST_BUILD, religionDrafts: RELIGION_DRAFTS };
/** The build children would hold. */
export const CHILDREN: Build = { test: false, religionDrafts: false };
/** True when religion drafts are kept out, so screens can say so. */
export const religionWaits = ({ test, religionDrafts }: Build = THIS_BUILD) => !(test && religionDrafts);
