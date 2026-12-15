/**
 * Cross-browser runs on the lab's Selenium Grid (Chrome, Firefox, Edge in parallel) against the self-hosted MediaWiki.
 * Results go to artifacts/results/web-<browser>.jsonl for the same grid report as the Android runs; each node's
 * recorder writes one video per session to artifacts/web-videos.
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.env.ARTIFACTS ?? '../artifacts');
const BROWSERS = (process.env.BROWSERS ?? 'chrome,firefox,MicrosoftEdge').split(',');
const LABEL: Record<string, string> = { chrome: 'Chrome', firefox: 'Firefox', msedge: 'Edge', MicrosoftEdge: 'Edge' };

export const config: WebdriverIO.Config = {
  runner: 'local',
  hostname: process.env.GRID_HOST ?? 'localhost',
  port: Number(process.env.GRID_PORT ?? 4444),
  path: '/',
  specs: ['./tests/**/*.spec.ts'],
  maxInstances: BROWSERS.length,
  capabilities: BROWSERS.map((b) => ({ browserName: b, 'se:name': `mediawiki-${b}` })),
  baseUrl: process.env.WIKI_URL ?? 'http://mediawiki',   // as the grid nodes see it
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: 90_000 },
  reporters: ['spec'],
  waitforTimeout: 15_000,
  logLevel: 'warn',
  afterTest: async (test, _context, result) => {
    const caps = browser.capabilities as WebdriverIO.Capabilities;
    const label = LABEL[String(caps.browserName)] ?? String(caps.browserName);
    fs.mkdirSync(path.join(OUT, 'results'), { recursive: true });
    if (!result.passed) {
      fs.mkdirSync(path.join(OUT, 'web-shots'), { recursive: true });
      await browser.saveScreenshot(path.join(OUT, 'web-shots', `${label}-${test.title.replace(/\W+/g, '-')}.png`)).catch(() => undefined);
    }
    fs.appendFileSync(path.join(OUT, 'results', `web-${label.toLowerCase()}.jsonl`), JSON.stringify({
      device: `web-${label.toLowerCase()}`, browser: label, version: String(caps.browserVersion ?? ''), formFactor: 'desktop',
      suite: test.parent, test: test.title, passed: result.passed, durationMs: result.duration,
      error: result.error?.message?.split('\n')[0] ?? null, session: browser.sessionId,
    }) + '\n');
  },
};
