# 5. iOS on a macOS runner, started by hand

Date: 2026-12-15. Status: accepted.

## Context
iOS simulators need macOS and Xcode; they cannot run in Docker. GitHub macOS runners bill minutes on private
repositories at a higher rate than Linux.

## Decision
`ios.yml` builds Wikipedia for iOS from source (`xcodebuild`, no signing, simulator SDK) and runs the XCUITest suite
through Appium on `macos-15`. It runs on manual dispatch only, after the owner approves the cost.

## Consequences
The iOS suite is written and linted but has not run in this showcase; the README says so.
