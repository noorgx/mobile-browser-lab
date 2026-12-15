import fs from 'node:fs';
import path from 'node:path';
import { $, browser, expect } from '@wdio/globals';

// AntennaPod built from source, tested against the podcast feed the lab serves itself (no public network).
// One ordered journey per device: each test starts where the previous one ended, like a person using the app.
const FEED = process.env.FEED_URL ?? 'http://10.77.0.10/feed.xml';
const id = (name: string) => $(`android=new UiSelector().resourceId("de.danoeh.antennapod.debug:id/${name}")`);
const text = (t: string) => $(`android=new UiSelector().text("${t}")`);
const scrollTo = (t: string) => $(`android=new UiScrollable(new UiSelector().scrollable(true)).scrollIntoView(new UiSelector().text("${t}"))`);

// Per-device known issues (android/known-issues.json): the check is skipped there and the result row says why.
const KNOWN: Record<string, Record<string, string>> = JSON.parse(fs.readFileSync(path.resolve('known-issues.json'), 'utf8'));
const deviceName = () => String(((browser.capabilities as Record<string, any>)['lab:device'] ?? (browser.requestedCapabilities as Record<string, any>)['lab:device'])?.name ?? '');
const knownIssue = (key: string): string | undefined => KNOWN[deviceName()]?.[key];
const note = (text: string) => { (globalThis as { labNote?: string }).labNote = text; };   // read by afterTest (same worker)

/** A slow emulator can still show "isn't responding" for a system process: wait it out instead of failing. */
async function dismissSystemDialog() {
  const wait = await text('Wait');
  if (await wait.isExisting()) await wait.click();
}

describe('AntennaPod', () => {
  beforeEach(dismissSystemDialog);

  it('starts with no subscriptions', async () => {
    await expect(text('Welcome to AntennaPod!')).toBeDisplayed({ wait: 60_000 });
    await (await id('bottom_navigation_subscriptions')).click();
    await expect(text('No subscriptions')).toBeDisplayed();
  });

  it('subscribes to a podcast by its RSS address', async () => {
    await (await id('subscriptions_add')).click();
    await (await scrollTo('Add podcast by RSS address')).click();
    await (await id('textInput')).setValue(FEED);
    await (await text('Confirm')).click();
    await expect(id('txtvTitle')).toHaveText('Lab Signals', { wait: 60_000 });   // feed preview, fetched from the lab (slow on CI emulators)
    await (await id('butSubscribe')).click();
    await expect(text('Episode 3: 660 Hz')).toBeDisplayed({ wait: 30_000 });
    await expect(text('Episode 1: 220 Hz')).toBeDisplayed();
  });

  it('downloads an episode, which joins the queue', async () => {
    await (await text('Episode 1: 220 Hz')).click();
    await expect(id('butAction2Text')).toHaveText('Download');
    await (await id('butAction2')).click();
    await expect(id('butAction1Text')).toHaveText('Play', { wait: 60_000 });   // downloaded: Stream becomes Play
    await expect(id('butAction2Text')).toHaveText('Delete');
    await (await id('bottom_navigation_queue')).click();
    await expect(text('Episode 1: 220 Hz')).toBeDisplayed();
    await expect(id('info_bar')).toHaveText(expect.stringContaining('1 episode'));
  });

  it('plays the downloaded episode', async () => {
    await (await text('Episode 1: 220 Hz')).click();
    await (await id('butAction1')).click();
    await expect(id('butAction1Text')).toHaveText('Pause', { wait: 20_000 });
    await expect(id('playerFragment')).toBeDisplayed();
    // The player rebuilds the progress view while playing: look it up again for each read.
    const position = async () => Number(await (await id('episodeProgress')).getAttribute('text'));
    const before = await position();
    const known = knownIssue('playback-position');
    if (known) {
      note(`position check skipped (known issue): ${known}`);
    } else {
      // Position moves while playing; on a software-rendered CI emulator the first seconds can stall, so wait for it.
      await browser.waitUntil(async () => (await position()) > before, { timeout: 20_000, interval: 1000, timeoutMsg: `playback position stayed at ${before}` });
    }
    await (await id('butAction1')).click();
    await expect(id('butAction1Text')).toHaveText('Play', { wait: 10_000 });
  });

  it('keeps the episode screen usable in landscape', async () => {
    await browser.setOrientation('LANDSCAPE');
    await expect(id('txtvTitle')).toHaveText('Episode 1: 220 Hz', { wait: 10_000 });
    await expect(id('butAction1')).toBeDisplayed();
    await browser.setOrientation('PORTRAIT');
  });

  it('deletes the download and the episode can be streamed again', async () => {
    await (await id('butAction2')).click();
    const confirm = await text('Confirm');
    if (await confirm.isExisting()) await confirm.click();
    await expect(id('butAction2Text')).toHaveText('Download', { wait: 15_000 });
    await expect(id('butAction1Text')).toHaveText('Stream');
  });
});
