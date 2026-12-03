# Migration to e2e

This file is generated from `scripts/migration.ts` by `node scripts/write-migration.ts`; edit the ledger there. `tests/migration.test.ts` fails when the ledger and the repository drift.

Source: Playwright driven directly from Vitest, in `apps/playground/tests`, `apps/stylex-consumer/tests` and `apps/storybook/tests/storybook-interface.test.ts`, with their helpers in `tests/support` (guide: https://e2e.com/docs/migrate/playwright.md, engine: https://e2e.com/docs/web.md)
e2e: `e2e.config.ts`, tests `apps/playground/tests/**/*.e2e.ts`
Start dependencies: none; `vp run test:e2e` builds the packages, and each target's `app.command` starts the built playground with `node dist/server/node.js` on a free port
Run old: `vp test <file>`
Run new: `vp run test:e2e`, or `vp run build:packages` and then `vp run e2e run <file>`
Harness: done, smoke `apps/playground/tests/text-input.e2e.ts` on every engine `enginesToVerify()` gives
Defect check: on

A ported test leaves the old runner in the same change. The repository allows no code comments, so a ported file does not name its source; this table does.

| Source | Tests | Status | e2e | e2e tests on each target | Notes |
| --- | --- | --- | --- | --- | --- |
| apps/configurator/tests/imports.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/configurator/tests/print-element.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/configurator/tests/scenes.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/playground/tests/behaviour-seam.test.ts | all | todo | - | - | Opens a page with scripts off in some cases, which `web()` cannot; those cases stay |
| apps/playground/tests/box.test.ts | "one pixel below the md breakpoint with scripts on, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md"; "at the md breakpoint with scripts on, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md" | ported | apps/playground/tests/box.e2e.ts | 2 | The scripts-on cascade cases port. Defect check: the Box root props removed, both suites fail |
| apps/playground/tests/box.test.ts | "with scripts off, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/button.test.ts | "a <button> named exactly Default is on the page and has the library's background, text colour and height"; "a consumer's plain class beats the library default it targets, and nothing else"; "a theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring"; "the nearest provider's primaryColor paints Outer theme in a dark island, in that element's own scheme, under an outer provider whose selector is an id"; "the nearest provider's primaryColor paints Inner theme on a scope that is a dark island, in that element's own scheme, under an outer provider whose selector is an id"; "the nearest provider's primaryColor paints Inner theme in a light island, in that element's own scheme, under an outer provider whose selector is an id"; "a consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else"; "unstyled leaves a button that looks like a button the library does not style, and keeps the stable class" | ported | apps/playground/tests/button.e2e.ts | 8 | The scripts-on Button cases port. Defect check: the Button background declarations removed, both suites fail |
| apps/playground/tests/button.test.ts | "the <button> named exactly Default is on the page with scripts off and has the library's background, text colour and height"; "a consumer's plain class beats the library default it targets with scripts off, and nothing else"; "with scripts off, the theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring"; "with scripts off, %s is painted by the nearest provider's primaryColor in that element's own scheme, under an outer provider whose selector is an id"; "with scripts off, the consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else"; "with scripts off, unstyled leaves a button looking like a button the library does not style, and keeps the stable class" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/color-scheme.test.ts | all | todo | - | - | Opens a page with scripts off in some cases, which `web()` cannot; those cases stay |
| apps/playground/tests/console-check.test.ts | all | stays | - | - | It tests the console check of the Vitest runner, which the `hydrated` fixture takes over in e2e, so it goes when the last playground test leaves Vitest |
| apps/playground/tests/consumer.test.ts | "a class and an attribute that change after the first render reach each component's root, and a class that classes names reaches its part"; "a consumer's ref receives the root element of every component"; "a consumer rethemes a subtree by a provider whose theme's primaryColor names another palette, scoped by cssVariablesSelector" | ported | apps/playground/tests/consumer.e2e.ts | 3 | The browser-driven consumer cases port. Defect check: the summary part props removed, both suites fail |
| apps/playground/tests/consumer.test.ts | "depends on no StyleX build plugin"; "gets server-rendered markup whose parts carry their stable classes, and a closed dialog"; "gets its own stylesheet before the library layer in the bundle" | stays | - | - | Manifest, server-renderer bytes and built-bundle checks run without driving a browser |
| apps/playground/tests/dev-diagnostics.test.ts | all | todo | - | - | Serves the development build with `vp dev`, so it needs a target of its own |
| apps/playground/tests/dev-server.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/playground/tests/disclosure.test.ts | "starts closed, opens on a click of its summary and closes on the next click"; "opens on Enter and closes on Space while its summary has focus"; "keeps a closed disclosure inside an open one looking closed"; "styles on a part beats the library's style and the consumer's class on that part, closed and open" | ported | apps/playground/tests/disclosure.e2e.ts | 4 | The scripts-on cases port. Defect check: the open summary background forced to the surface token, both suites fail |
| apps/playground/tests/disclosure.test.ts | "a disclosure opens with scripts turned off"; "scripts off: a part's styles beat the library and the consumer's class, closed and open" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/font-family.test.ts | "with scripts on, the page's text, a Button and a TextInput take the --solix-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names"; "with the built stylesheet alone, an unlayered rule on <html> gives the page's text the font of the app or the library as the README says"; "with the built stylesheet alone, a rule on <html> in a layer the app declares after the library's stylesheet gives the page's text the font of the app or the library as the README says"; "with the built stylesheet alone, a rule on <html> in a layer the app declares before the library's stylesheet gives the page's text the font of the app or the library as the README says"; "with the built stylesheet alone, the same layers, with ui-sdk and solix listed first in the app's order statement gives the page's text the font of the app or the library as the README says"; "with the built stylesheet alone, a rule on <body> in a layer the app declares before the library's stylesheet gives the page's text the font of the app or the library as the README says" | ported | apps/playground/tests/font-family.e2e.ts | 6 | The scripts-on font and stylesheet-only cascade cases port. Defect check: the page font declaration removed, both suites fail |
| apps/playground/tests/font-family.test.ts | "with scripts off, the page's text, a Button and a TextInput take the --solix-font-family token's default and not the browser's own font, and the provider's fontFamily reaches only what its selector names" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/keyboard-table.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/playground/tests/layer-order.test.ts | all | stays | - | - | It server-renders the built components in the test process; e2e compiles their preserved JSX as React because Solid has no automatic jsx runtime |
| apps/playground/tests/layout.test.ts | all | todo | - | - | Opens a page with scripts off in some cases, which `web()` cannot; those cases stay |
| apps/playground/tests/modal-protocol.test.ts | all | todo | - | - | Generated sequences with fast-check, which have no e2e counterpart yet |
| apps/playground/tests/modal.test.ts | "starts closed and opens as a modal over the page when the app asks"; "tells the app it closed, whichever way the user closed it"; "stays open when the user presses inside it" | ported | apps/playground/tests/modal.e2e.ts | 3 | The scripts-on Modal cases port. Defect check: the dialog forced open with hydration close removed, both suites fail |
| apps/playground/tests/modal.test.ts | "a modal stays closed with scripts turned off" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/primitives-hydration.test.ts | all | todo | - | - | - |
| apps/playground/tests/style-nonce.test.ts | all | todo | - | - | Opens a page with scripts off in some cases, which `web()` cannot; those cases stay |
| apps/playground/tests/tabs-protocol.test.ts | all | todo | - | - | Generated sequences with fast-check, which have no e2e counterpart yet |
| apps/playground/tests/tabs.model.test.ts | all | todo | - | - | Replays the state graph of the Tabs models step by step, which has no e2e counterpart yet |
| apps/playground/tests/tabs.test.ts | all | todo | - | - | Opens a page with scripts off in some cases, which `web()` cannot; those cases stay |
| apps/playground/tests/targets.test.ts | all | stays | - | - | It checks the element numbering that styleOf reads through against Playwright's own locators, so it needs Playwright itself |
| apps/playground/tests/text-input.test.ts | "has the library's border, height, background and text colour"; "a consumer's plain class beats the library's background, and the height stays the library's"; "shows the error border only after the user has committed an invalid value"; "takes the primary border while it has keyboard focus"; "looks disabled and cannot be typed in when disabled" | ported | apps/playground/tests/text-input.e2e.ts | 7 | The commit test splits into three, one per outcome. Defect check: `:user-invalid` given the border token, both suites fail |
| apps/playground/tests/text-input.test.ts | "a text input has the library's border with scripts turned off" | stays | - | - | `web()` has no `javaScriptEnabled` |
| apps/playground/tests/ui-sdk-strict.test.ts | all | todo | - | - | Serves the development build with `vp dev`, so it needs a target of its own |
| apps/storybook/tests/accessibility-scan.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/broken-stories.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/every-value-judge.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/every-value-stories.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/stories-in-verify.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/story-controls-watch.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/story-controls.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/story-coverage.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/story-spec.test.ts | all | stays | - | - | Vitest runs it without driving Playwright itself, so it stays outside the migration |
| apps/storybook/tests/storybook-interface.test.ts | all | todo | - | - | Serves another app, so it needs an e2e config of its own |
| apps/stylex-consumer/tests/stylex-consumer.test.ts | all | todo | - | - | Serves another app, so it needs an e2e config of its own |

44 rows: 7 ported, 24 stays, 13 todo.

## Shared helpers

| Source | e2e | Used by |
| --- | --- | --- |
| tests/support/global-setup.ts, which starts the playground | `app.command` of each target in `e2e.config.ts` | every e2e test |
| tests/support/served-app.ts `inEveryEngine()` | one target per engine of `enginesToVerify()` in `e2e.config.ts` | every e2e test |
| apps/playground/tests/support/opening.ts `opened()` until `hydrated` | apps/playground/tests/support/e2e-playground.ts `openedHydrated()`, with apps/playground/tests/support/readiness.ts, which both share | every e2e test |
| the console listening of opening.ts and console-check.ts | tests/support/console-recorder.ts, an init script whose records the `hydrated` fixture checks after each test, matched against `reportsToTheConsole` as `opened` matches | every e2e test |
| apps/playground/tests/support/playground.ts `openPage()` and `computed()` | the `expected` and `styleOf` fixtures of e2e-playground.ts, with apps/playground/tests/support/targets.ts | text-input, disclosure |
| scripts/expected-values.ts `expectedValues()` | the same function, given each runner's reader | text-input, disclosure |
| tests/support/server-process.ts | not ported: `app.command` of each target takes its place | |

## Gaps

- `web()` takes no `javaScriptEnabled`, and the guide does not list it, so every test that opens a page with scripts off stays in the old runner.
- `page.on('console')` and `page.on('pageerror')` are "Planned" in the guide. An init script records `console.error`, `console.warn`, uncaught errors, unhandled rejections, resources that fail to load and refusals of the page's content security policy. A message the browser itself logs for any other reason reaches only the old runner.
- `locator.evaluate()` is "Planned". `styleOf` numbers the page's elements, asks the runner's own `getByRole` or `getByText` for the number of the one element it finds, and reads the computed style of that element.
- e2e saves a screenshot of every failed test under `.e2e/results/<test>/attempt-<n>/screenshots`, and no option turns it off. `.e2e` is ignored by git, and no workflow uploads it.
- When a test fails, e2e's capture of the failed screen adds a stylesheet that the playground's policy refuses, so the trace's App log shows `Refused to apply a stylesheet` at the failing step. It is e2e's, not the app's.
- e2e sends anonymous telemetry unless `E2E_TELEMETRY_DISABLED=1` is set, which the root `e2e` script does: run it as `vp run e2e <command>`.
- color-scheme's storage-event test opens a second page in the same context. `browser.newTab()` covers that; it has not been tried yet.
- Generated sequences with fast-check (tabs-protocol, modal-protocol) have no e2e counterpart and have not been tried.

## Next

apps/playground/tests/button.test.ts, whose browser-driven rows use the ported helpers.
