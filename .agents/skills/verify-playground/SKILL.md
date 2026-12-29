---
name: verify-playground
description: Drives the playground, the repository's consumer app, the way a user and a consumer's code meet it. It drives the production build served by Node and the development build, in Chromium, Firefox and WebKit, through the playground's Playwright tests, and the StyleX consumer for a class StyleX compiles. Use to prove a change a user or a consumer can see on a page, and when a change touches a path that `features/README.md` lists.
---

# Verify the playground

The playground in `apps/playground` is a consumer with no StyleX build setup. It depends on no StyleX package and imports the library's built stylesheet. The StyleX consumer in `apps/stylex-consumer` compiles its own StyleX and is a second way into one feature, restyling a component. Each file in `features/` maps one feature a user reaches to the tests that drive it.

## Launch

Run the drive unattended, at the repository root:

```bash
vp test <files>
```

The run builds the packages with `NODE_ENV=production`, then `tests/support/global-setup.ts` starts `node dist/server/node.js` in `apps/playground` on a port the system gives and hands its address to the tests as `playgroundUrl`. A page is usable when `opened` in `apps/playground/tests/support/opening.ts` sees `data-hydrated` on `<html>` and the document has finished arriving, within `hydrationTimeout`. Otherwise it fails with `the page did not become ready` and what the page said. The supervisor stops the server when the run ends, however it ends.

The e2e tests, `apps/playground/tests/**/*.e2e.ts`, run under e2e rather than Vitest. Run them through the root `e2e` script, which turns e2e's telemetry off:

```bash
vp run build:packages
vp run e2e run <files>
```

`vp run test:e2e` builds the packages and runs every e2e test. `e2e.config.ts` has one target for each engine that `enginesToVerify()` in `scripts/browser-engines.mjs` gives, and each target starts and stops its own server and logs it to `.e2e/logs/playground-<engine>.log`. The `hydrated` fixture of `apps/playground/tests/support/e2e-playground.ts` waits for the page as `opened` does. `apps/playground/tests/dev/dev-diagnostics.e2e.ts` drives the development server that `e2e.dev.config.ts` starts, and the two agent replays in `apps/playground/tests/dev` drive the one that `e2e.agents.config.ts` starts. `apps/stylex-consumer/tests/stylex-consumer.e2e.ts` drives the StyleX consumer that `e2e.stylex.config.ts` serves.

To look at the page yourself, start the server through `scripts/app-server.ts`:

```bash
NODE_ENV=production vp run -r build
cd apps/playground
PORT=0 HOST=127.0.0.1 node ../../scripts/app-server.ts start playground node dist/server/node.js
```

It starts the server under `tests/support/server-supervisor.ts`, waits until it answers, and prints `http://127.0.0.1:<port>/`. The server's output is in `.app-servers/playground.log` at the repository root. For the development build, run `NODE_ENV=development node ../../scripts/app-server.ts start playground-dev vp dev --force --host 127.0.0.1 --port 0 --strictPort` in `apps/playground`. `Cleanup` stops either.

Two runs never meet, because each server takes the port the system gives it. Do not rebuild while a server you started by hand still serves, because both read the same `dist`.

## Doctor

Run this read-only check before the first drive and after any failed drive:

```bash
node --version
node --input-type=module -e 'const { enginesToVerify } = await import("./scripts/browser-engines.mjs"); console.log(enginesToVerify().join(" "))'
```

Node must match `engines` in `package.json`. The second line prints the installed engines. With `CI` set and an engine missing, it throws with the install command. A drive always builds first, so the build it drives is always the checkout's own. A `dist` built from other sources is refused, with the advice to run `vp run -r build`.

For e2e, `vp run e2e list apps/playground/tests/text-input.e2e.ts` loads the config and starts nothing. It must exit 0 and list each test once on each target. `vp run e2e doctor` checks the config and the engines without starting a server, and reports that no model is configured, which the e2e suite intends.

For a server you started by hand, check the URL that start printed:

```bash
curl -sS -o /dev/null -D - "$URL" | grep -iE "^HTTP/1.1 200|^content-security-policy: style-src 'self' 'nonce-"
```

Both lines must show. When a drive fails before any test, the global setup prints `The playground did not start` and what the server printed. Read that output before you drive again.

## Drive

The drive is the playground's Playwright tests, its e2e tests and the StyleX consumer's test, which each feature file names. This skill adds no drive script of its own. The tests reach the page through these handles:

- Roles and accessible names from the sections in `apps/playground/src/sections`.
- Names read from the setups modules beside the sections, never written in the test.
- `opened` as the one navigation.
- `inEveryEngine` and `computed` from `tests/support/served-app.ts`, and `openPage` from `apps/playground/tests/support/playground.ts`.
- `stateOf` and `clickTab` from `apps/playground/tests/support/tabs.ts`.
- The engines that `enginesToVerify()` in `scripts/browser-engines.mjs` gives.

An e2e test imports `test` from `apps/playground/tests/support/e2e-playground.ts`. Its `hydrated` fixture opens `/`, waits for hydration and the rest of the document, and fails the test on any console problem that `tests/support/console-recorder.ts` recorded, unless the file overrides `reportsToTheConsole` with that exact report. The test addresses an element by a target from `apps/playground/tests/support/targets.ts`, a role and an accessible name or, for an element with no role, its text. `located` acts on it, `styleOf` reads its computed style from the same element, `expected` gives the value the library's tokens should give, and `committed` fills a field and moves focus away. A test that moves to e2e leaves its Vitest file in the same change. `MIGRATION.md`, generated by `node scripts/write-migration.ts` from the ledger in `scripts/migration`, says which tests moved and which stay.

A test that proves the page ignores something acts on the ignored part last, then reads that nothing changed. A watched action after it overwrites the wrong value, and the test passes on the broken code.

The drive reads values, never pixels: a computed colour, an attribute, the markup's bytes, a header.

A user path that no test drives is a gap in the drive. Fix the gap as a test commit of its own, as step 3 of `open-pull-request` asks, and then name the new test in the feature file as `` `<path>` drives "<title>" ``, with its title as the file declares it. `featureTestTitleProblems` in `scripts/verification-skills.ts`, which `tests/repository-conventions.test.ts` runs over every feature file, fails a title that the named file does not declare.

An e2e test scopes each read to its section with `inSection(page, id)` from `apps/playground/tests/support/in-section.ts` and gives each name with `{ exact: true }` or a RegExp. `tests/rules/playground-locator-ratchet.test.ts` fails a file whose page-wide reads or inexact names rise above, or fall below, its baseline in `tests/rules/fixtures/playground-locator-ratchet.ts`, so lower the baseline in the same change when they fall.

## Evidence

Run the drive with Vitest's JSON reporter beside the default one:

```bash
vp test <files> --reporter=default --reporter=json --outputFile.json="${TMPDIR:-/tmp}/osechi-verify/verify-playground/<run>/report.json"
```

Each test's name states a user action and the state it leads to, and each assertion compares the value the page shows with the value the promise gives. The tests also read side effects: the stored scheme in `localStorage`, the app's own record of the modal, the `Controlled value` and `Held requests` outputs, and the policy header. Keep the Vitest report outside the checkout, under `${TMPDIR:-/tmp}/osechi-verify/verify-playground/<run>/`. No cleanup touches it.

An e2e run writes `.e2e/report.json`. A failed e2e test gets `.e2e/results/<test>/trace.md` and a screenshot of the failed screen. The next run clears `.e2e/results/`, so a proof that must outlive it runs with `--output .e2e/proof/<name>`. Only e2e captures the screen, and `tests/rules/script-files.test.ts` refuses every Playwright capture in a script file.

A pull request that changes a path `features/README.md` lists carries a video of the e2e drive. `ffmpeg -version` must work. e2e masks nothing in a video, so keep every secret off the screen while it records. Commit every change to a tracked file before you record, because the packer refuses a report that names no commit or that marks the checkout dirty. e2e counts only tracked files when it marks a checkout dirty, so the packer does not see a new file that you have not added. e2e also leaves the mark out when `git status` does not answer within one second, and the packer accepts a report without the mark. Record the drive into a directory inside the checkout, then pack it:

```bash
vp run build:packages
vp run e2e run <files> --video on --output .e2e/proof/<name>
node scripts/pack-video-evidence.ts .e2e/proof/<name>
```

The packer writes `<target>.mp4` and `<target>.txt` into `.e2e/proof/<name>/evidence/` for each target and prints `commit <sha7>`, the commit the run recorded. The `.txt` file gives one line per test with the offset where its video starts, and one line for a serial group's title path, not one for each member. It also writes `<target>-<image>.png` for each case whose captions take a still, with those stills side by side. A caption takes one when its last argument is `{ image, parts }`: `image` names the case, and each of `parts`, the locators to look at, gets a red frame with its place in the list as its number, and an arrow where one covers nothing. The video shows the same marks while the caption stands. Every caption of a recorded drive is in Japanese, and `caption` stops a recording that has an English one. `apps/playground/tests/checkbox-looks.e2e.ts` is the model.

Put the packed `.mp4`, `.txt` and `.png` files in one folder, in the place the project's own instructions name for evidence. Then write the line that `videoLine` in `scripts/pull-request-text.ts` begins in `## Verification`, with the printed commit and one https URL of that folder or of an index of it. When the project's instructions name no place for the files, write the line as `not recorded` with that reason.

The video shows only the e2e tests. A run that prints `video segment ... could not be finalized` lost the video of that whole attempt, and of every member of a serial group, such as the group `every step of the model of …` in `apps/playground/tests/tabs.model.e2e.ts`. Read `<target>.txt` to see which drives the packed video holds. When the change needs a drive that is missing there, write the line as `not recorded: <reason>` and name that drive in the reason. Once the packed files are in place and the line is written, delete the whole `--output` directory with `rm -r .e2e/proof/<name>`. The packed files are the evidence. Delete it too when the line says `not recorded`.

## Cleanup

Nothing that a `vp test` run or an e2e run starts outlives it. Stop a server you started with `node scripts/app-server.ts stop playground`, or `stop playground-dev`, at the repository root. It signals only the pid in the server's pidfile, and the supervisor then stops the server's process group. Never kill the supervisor outright: its server would keep running, and `stop` would no longer find it. Leave `dist`, the build and the evidence directory alone.

## Helpers

The skill ships no script. A new drive uses the repository's test support: `opened`, `openPage`, `inEveryEngine`, `computed`, `startServer`, `viteOnAFreePort`, `stateOf` and `clickTab`. A new e2e drive uses `test`, `located` and `committed` from `apps/playground/tests/support/e2e-playground.ts`, `inSection` from `apps/playground/tests/support/in-section.ts`, and `pressOutside` from `apps/playground/tests/support/press-outside.ts`.
