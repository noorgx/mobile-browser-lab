// Dev aid: opens AntennaPod on one emulator and saves the element tree and a screenshot of each step, so tests use
// real resource ids. Usage: node scripts/inspect.mjs [port] [step...]  (steps: tap:<resource-id or text>, type:<text>, back)
import fs from 'node:fs';
import { remote } from 'webdriverio';

const [port = '4714', ...steps] = process.argv.slice(2);
const out = '../artifacts/inspect';
fs.mkdirSync(out, { recursive: true });

const driver = await remote({
  hostname: 'localhost', port: Number(port), path: '/', logLevel: 'error',
  capabilities: {
    platformName: 'Android', 'appium:automationName': 'UiAutomator2', 'appium:app': 'http://10.77.0.10/apk/antennapod.apk',
    'appium:appWaitActivity': '*', 'appium:autoGrantPermissions': true, 'appium:noReset': false,
    'appium:uiautomator2ServerInstallTimeout': 120000, 'appium:adbExecTimeout': 120000,
  },
});

async function dump(name) {
  const xml = await driver.getPageSource();
  fs.writeFileSync(`${out}/${name}.xml`, xml);
  await driver.saveScreenshot(`${out}/${name}.png`);
  const ids = [...new Set([...xml.matchAll(/resource-id="([^"]+)"/g)].map((m) => m[1]))];
  const texts = [...new Set([...xml.matchAll(/ text="([^"]+)"/g)].map((m) => m[1]))].slice(0, 40);
  console.log(`--- ${name}: activity ${await driver.getCurrentActivity()}`);
  console.log('ids:', ids.filter((i) => i.includes('antennapod')).map((i) => i.split('/')[1]).join(' '));
  console.log('texts:', texts.join(' | '));
}

try {
  await driver.pause(2500);
  await dump('00-start');
  let i = 1;
  for (const step of steps) {
    const [kind, ...rest] = step.split(':');
    const arg = rest.join(':');
    if (kind === 'tap') {
      const isId = /^[a-z][A-Za-z0-9_]+$/.test(arg);   // resource ids start lowercase; anything else is visible text
      const target = isId ? `new UiSelector().resourceId("de.danoeh.antennapod.debug:id/${arg}")` : `new UiSelector().textContains("${arg}")`;
      let el = await driver.$(`android=${target}`);
      if (!(await el.isExisting())) el = await driver.$(`android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(${target})`);
      await el.click();
    } else if (kind === 'type') {
      await (await driver.$('//android.widget.EditText')).setValue(arg);
    } else if (kind === 'back') {
      await driver.back();
    }
    await driver.pause(2000);
    await dump(`${String(i++).padStart(2, '0')}-${kind}`);
  }
} finally {
  await driver.deleteSession();
}
