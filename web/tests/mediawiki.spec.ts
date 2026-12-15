import { $, $$, browser, expect } from '@wdio/globals';

const EDITOR_PASS = 'editor-local-only-pass';   // local test value, set by web/mediawiki/install.sh

describe('MediaWiki', () => {
  beforeEach(async () => {
    await browser.setWindowSize(1440, 900);
  });

  it('renders the main page with its section links', async () => {
    await browser.url('/index.php?title=Main_Page');
    await expect($('#firstHeading')).toHaveText('Main Page');
    await expect($('#mw-content-text a[title="Podcast feeds"]')).toBeDisplayed();
    await expect($$('#mw-content-text li')).toBeElementsArrayOfSize(3);
  });

  it('finds a page through search', async () => {
    await browser.url('/index.php?title=Special:Search&search=enclosure&fulltext=1');
    await expect($('.mw-search-result-heading a')).toHaveText('Podcast feeds');
  });

  it('renders a wikitable with every row', async () => {
    await browser.url('/index.php?title=Podcast_feeds');
    await expect($$('table.wikitable tr')).toBeElementsArrayOfSize(4);   // header and 3 rows
    await expect($('table.wikitable')).toHaveText(expect.stringContaining('enclosure'));
  });

  it('lists the pages of a category', async () => {
    await browser.url('/index.php?title=Category:Lab');
    await expect($('#mw-pages')).toHaveText(expect.stringContaining('Android versions'));
    await expect($('#mw-pages')).toHaveText(expect.stringContaining('Test lab'));
  });

  it('a signed-in editor changes a page and the history shows it', async () => {
    const name = String((browser.capabilities as WebdriverIO.Capabilities).browserName);
    const page = `Sandbox_${name}`;   // one page per browser: three browsers saving one page at once is a real edit conflict
    const stamp = `Checked in ${name} at ${Date.now()}`;
    await browser.url('/index.php?title=Special:UserLogin');
    await $('#wpName1').setValue('Editor');
    await $('#wpPassword1').setValue(EDITOR_PASS);
    await $('#wpLoginAttempt').click();
    await expect($('#pt-logout, #pt-userpage-2, #pt-userpage')).toBeExisting();

    await browser.url(`/index.php?title=${page}&action=edit`);
    const box = await $('#wpTextbox1');
    await box.waitForDisplayed();
    await box.addValue(`\n\n${stamp}`);
    await $('#wpSummary').setValue('cross-browser check');
    await $('#wpSave').click();
    await expect($('#mw-content-text')).toHaveText(expect.stringContaining(stamp));

    await browser.url(`/index.php?title=${page}&action=history`);
    await expect($('#pagehistory')).toHaveText(expect.stringContaining('cross-browser check'));
  });

  it('collapses the sidebar into a menu at phone width', async () => {
    await browser.setWindowSize(390, 844);
    await browser.url('/index.php?title=Main_Page');
    await expect($('#vector-main-menu-dropdown-checkbox, #vector-main-menu-dropdown')).toBeExisting();
    await expect($('#vector-main-menu-pinned-container')).not.toBeDisplayed();
  });
});
