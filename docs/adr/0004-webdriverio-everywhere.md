# 4. WebdriverIO for Android, iOS and web

Date: 2026-12-15. Status: accepted.

## Options
1. **WebdriverIO** (TypeScript): Appium UiAutomator2, XCUITest and Selenium Grid through one API.
2. **Java + TestNG + Appium java-client**, Selenium for web.
3. **Espresso / XCUITest natively**: fastest, but two languages and no browser coverage.

## Decision
Option 1: one runner, one assertion library, one result format (JSON Lines per device) for all three surfaces, so
one report covers everything. Video comes from Appium's screen recording on mobile and from Selenium's recorder
containers on the web (one session per node, so one video per session).

## Consequences
Native-framework speed is traded for one toolchain. A failed test always leaves a video, a screenshot and a row
with the error.
