/**
 * One capability per emulator container, all in parallel. DEVICES lists them as name:apiLevel:formFactor:host:port,
 * e.g. "android-14:34:phone:localhost:4714,android-14-tablet:34:tablet:localhost:4724" (default: every lab device).
 * Each test is screen-recorded (Appium startRecordingScreen) and written to artifacts/ with a per-device result file.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ALL = [
  'android-10:29:phone:localhost:4710', 'android-11:30:phone:localhost:4711', 'android-12:32:phone:localhost:4712',
  'android-13:33:phone:localhost:4713', 'android-14:34:phone:localhost:4714', 'android-15:35:phone:localhost:4715',
  'android-11-tablet:30:tablet:localhost:4721', 'android-14-tablet:34:tablet:localhost:4724',
].join(',');
const OUT = path.resolve(process.env.ARTIFACTS ?? '../artifacts');
// Appium runs inside each container and fetches the APK from the lab's web server.
const APK_URL = process.env.APK_URL ?? 'http://10.77.0.10/apk/antennapod.apk';

const devices = (process.env.DEVICES ?? ALL).split(',').filter(Boolean).map((d) => {
  const [name, api, formFactor, hostname, port] = d.split(':');
  return { name, api: Number(api), formFactor, hostname, port: Number(port) };
});

const safe = (s: string) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['./tests/**/*.spec.ts'],
  maxInstances: devices.length,
  specFileRetries: process.env.CI ? 1 : 0,   // a retry reruns the whole journey; the report keeps the latest result
  capabilities: devices.map((d) => ({
    hostname: d.hostname,
    port: d.port,
    path: '/',
    platformName: 'Android',
    'appium:automationName': 'UiAutomator2',
    'appium:app': APK_URL,
    'appium:appWaitActivity': '*',            // package and launch activity are read from the APK; the splash hands over
    'appium:autoGrantPermissions': true,
    'appium:newCommandTimeout': 240,
    'appium:uiautomator2ServerInstallTimeout': 120_000,
    'appium:uiautomator2ServerLaunchTimeout': 180_000,   // CI emulators render in software and are slow right after boot
    'appium:androidInstallTimeout': 180_000,
    'appium:appWaitDuration': 120_000,
    'appium:disableWindowAnimation': true,
    'appium:adbExecTimeout': 120_000,
    'lab:device': d,
  })) as WebdriverIO.Capabilities[],
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 180_000 },
  reporters: ['spec'],
  waitforTimeout: 20_000,
  connectionRetryCount: 2,
  connectionRetryTimeout: 240_000,
  logLevel: 'warn',

  // Every device: package manager up, on Wi-Fi with the feed reachable, animations off (scripts/settle-emulator.sh).
  onPrepare: () => {
    if (process.env.SKIP_SETTLE) return;
    for (const d of devices) {
      const out = execFileSync('bash', [path.resolve('../scripts/settle-emulator.sh'), d.name], { cwd: path.resolve('..'), encoding: 'utf8' });
      console.log(`[settle] ${d.name}: ${out.trim().split('\n').pop()}`);
    }
  },

  beforeTest: async () => {
    await browser.startRecordingScreen({ timeLimit: '180', bitRate: '2000000' })   // device's own size: tablets record in landscape.catch(() => undefined);
  },

  afterTest: async (test, _context, result) => {
    const d = (browser.capabilities as Record<string, any>)['lab:device'] ?? (browser.requestedCapabilities as Record<string, any>)['lab:device'];
    const dir = path.join(OUT, 'videos', d.name);
    fs.mkdirSync(dir, { recursive: true });
    let video: string | null = null;
    try {
      const b64 = await browser.stopRecordingScreen();
      video = path.join('videos', d.name, `${safe(test.title)}.mp4`);
      fs.writeFileSync(path.join(OUT, video), Buffer.from(b64, 'base64'));
    } catch { /* recording unsupported on this image: result still counts */ }
    if (!result.passed) {
      const shot = path.join(dir, `${safe(test.title)}.png`);
      await browser.saveScreenshot(shot).catch(() => undefined);
    }
    fs.mkdirSync(path.join(OUT, 'results'), { recursive: true });
    fs.appendFileSync(path.join(OUT, 'results', `${d.name}.jsonl`), JSON.stringify({
      device: d.name, api: d.api, formFactor: d.formFactor, suite: test.parent, test: test.title,
      passed: result.passed, durationMs: result.duration, error: result.error?.message?.split('\n')[0] ?? null, video,
      note: (globalThis as { labNote?: string }).labNote ?? null,
    }) + '\n');
    (globalThis as { labNote?: string }).labNote = undefined;
  },
};
