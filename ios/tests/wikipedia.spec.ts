import { $, browser, expect } from '@wdio/globals';

// Accessibility ids from the Wikipedia iOS app. First launch shows an onboarding carousel.
const byId = (id: string) => $(`~${id}`);

describe('Wikipedia iOS', () => {
  before(async () => {
    const skip = await byId('Skip');
    if (await skip.isExisting()) await skip.click();
    const done = await $('-ios predicate string:label == "Done" OR label == "Get started"');
    if (await done.isExisting()) await done.click();
  });

  it('searches and opens an article', async () => {
    await $('-ios predicate string:type == "XCUIElementTypeSearchField"').setValue('Podcast');
    await $('-ios predicate string:type == "XCUIElementTypeCell" AND label BEGINSWITH "Podcast"').click();
    await expect($('-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "Podcast"')).toBeDisplayed();
  });

  it('saves the article and finds it under Saved', async () => {
    await $('-ios predicate string:label CONTAINS "Save for later"').click();
    await $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Saved"').click();
    await expect($('-ios predicate string:type == "XCUIElementTypeCell" AND label CONTAINS "Podcast"')).toBeDisplayed();
  });

  it('keeps working after rotation', async () => {
    await browser.setOrientation('LANDSCAPE');
    await expect($('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Saved"')).toBeDisplayed();
    await browser.setOrientation('PORTRAIT');
  });
});
