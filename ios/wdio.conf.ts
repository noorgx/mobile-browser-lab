/**
 * iOS runs: Wikipedia for iOS built from source on a macOS runner, driven by Appium's XCUITest driver on an
 * iPhone simulator. Simulators need macOS, so this cannot run in the Docker lab (see .github/workflows/ios.yml).
 * APP = path to the .app built by xcodebuild (CODE_SIGNING_ALLOWED=NO, iphonesimulator SDK).
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.env.ARTIFACTS ?? '../artifacts');
const DEVICE = process.env.IOS_DEVICE ?? 'iPhone 16';
const OS = process.env.IOS_VERSION ?? '18.5';

export const config: WebdriverIO.Config = {
  runner: 'local',
  port: 4723,
  path: '/',
  specs: ['./tests/**/*.spec.ts'],
  maxInstances: 1,
  capabilities: [{
    platformName: 'iOS',
    'appium:automationName': 'XCUITest',
    'appium:deviceName': DEVICE,
    'appium:platformVersion': OS,
    'appium:app': process.env.APP,
    'appium:wdaLaunchTimeout': 240_000,
    'appium:newCommandTimeout': 240,
  }],
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 240_000 },
  reporters: ['spec'],
  waitforTimeout: 30_000,
  logLevel: 'warn',
  beforeTest: async () => { await browser.startRecordingScreen().catch(() => undefined); },
  afterTest: async (test, _c, result) => {
    const dir = path.join(OUT, 'videos', 'ios');
    fs.mkdirSync(dir, { recursive: true });
    let video: string | null = null;
    try {
      const b64 = await browser.stopRecordingScreen();
      video = path.join('videos', 'ios', `${test.title.replace(/\W+/g, '-').toLowerCase()}.mp4`);
      fs.writeFileSync(path.join(OUT, video), Buffer.from(b64, 'base64'));
    } catch { /* no recording */ }
    fs.mkdirSync(path.join(OUT, 'results'), { recursive: true });
    fs.appendFileSync(path.join(OUT, 'results', 'ios.jsonl'), JSON.stringify({ device: `ios-${OS}`, browser: `iOS ${OS} ${DEVICE}`, version: OS, formFactor: 'phone',
      suite: test.parent, test: test.title, passed: result.passed, durationMs: result.duration, error: result.error?.message?.split('\n')[0] ?? null, video }) + '\n');
  },
};
