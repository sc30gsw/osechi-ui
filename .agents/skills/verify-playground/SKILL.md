---
name: verify-playground
description: Drives the playground, the repository's consumer app, the way a user and a consumer's code meet it. It drives the production build served by Node and the development build, in Chromium, Firefox and WebKit, through the playground's Playwright tests, and the StyleX consumer for a class StyleX compiles. Use to prove a change a user or a consumer can see on a page, and when a change touches a path that `features/README.md` lists.
---

# Verify the playground

The playground in `apps/playground` is a consumer with no StyleX build setup. It depends on no StyleX package and imports the library's built stylesheet. The StyleX consumer in `apps/stylex-consumer` compiles its own StyleX and is a second way into one feature, restyling a component. `features/README.md` maps each feature a user reaches to the tests that drive it.

## Launch

Run the drive unattended, at the repository root:

```bash
vp test <files>
```

1. `tests/support/build-packages.ts` runs `vp run -r build` with `NODE_ENV=production`, with `--cache` inside a skill-check worktree, before any project's global setup.
2. `tests/support/global-setup.ts` starts `node dist/server/node.js` in `apps/playground` through `startServer` in `tests/support/server-process.ts`. It runs under `tests/support/server-supervisor.ts`, with `PORT=0` and `HOST=127.0.0.1`, and gives its address to the tests as `playgroundUrl`.
3. The server is up when `startServer` has read the `http://127.0.0.1:<port>` address the server printed and that address answers, within 20 s.
4. A page is usable, not merely answering, when `opened` in `apps/playground/tests/support/opening.ts` sees `data-hydrated` on `<html>` and the document has finished arriving, both within `hydrationTimeout`, 10 s. It waits for the document because a part the server streams after the mark could move the page under a click. Otherwise it fails with `the page did not become ready` and what the page said.
5. Teardown happens on its own. The supervisor stops the server's process group when the run ends, however it ends, and kills the group 5 s after SIGTERM.

The e2e tests, `apps/playground/tests/**/*.e2e.ts`, run under e2e rather than Vitest. Run them through the root `e2e` script, which turns e2e's telemetry off:

```bash
vp run build:packages
vp run e2e run <files>
```

`vp run test:e2e` builds the packages and runs every e2e test. `e2e.config.ts` has one target for each engine that `enginesToVerify()` in `scripts/browser-engines.mjs` gives. Each target starts `node dist/server/node.js` in `apps/playground` on a port the runner picks, with `HOST=127.0.0.1`, waits until it answers, logs the server to `.e2e/logs/playground-<engine>.log`, and stops it after the run. A page is usable when the `hydrated` fixture of `apps/playground/tests/support/e2e-playground.ts` sees `data-hydrated` on `<html>` and the document has finished arriving, both within `hydrationTimeout` from `apps/playground/tests/support/readiness.ts`. Otherwise it fails with `the page did not become ready` and what the console recorder heard.

`apps/playground/tests/dev/dev-diagnostics.e2e.ts` drives the development server that `e2e.dev.config.ts` starts. `apps/stylex-consumer/tests/stylex-consumer.e2e.ts` drives the StyleX consumer that `e2e.stylex.config.ts` serves with `vp preview` after its build service finishes.

To look at the page yourself, start the server through `scripts/app-server.ts`:

```bash
NODE_ENV=production vp run -r build
cd apps/playground
PORT=0 HOST=127.0.0.1 node ../../scripts/app-server.ts start playground node dist/server/node.js
```

It starts the server under `tests/support/server-supervisor.ts`, in a session of its own, waits until the server answers, and prints `http://127.0.0.1:<port>/`. The supervisor's pid is in `.app-servers/playground.pid` at the repository root, and the server's output in `.app-servers/playground.log` beside it. When the server exits or does not answer, start stops what it started and prints the end of that log. For the development build, run `NODE_ENV=development node ../../scripts/app-server.ts start playground-dev vp dev --force --host 127.0.0.1 --port 0 --strictPort` in `apps/playground`. `Cleanup` stops either.

Two runs never meet. Each server takes the port the system gives it, which `tests/concurrent-runs.test.ts` holds. Do not rebuild while a server you started by hand still serves, because both read the same `dist`.

## Doctor

Run this read-only check before the first drive and after any failed drive:

```bash
node --version
node --input-type=module -e 'const { enginesToVerify } = await import("./scripts/browser-engines.mjs"); console.log(enginesToVerify().join(" "))'
```

Node must match `engines` in `package.json`. The second line prints the installed engines. With `CI` set and an engine missing, it throws with the install command, `vp exec playwright install --with-deps <engines>`. A drive always builds first, so the build it drives is always the checkout's own. The playground's config refuses, through `builtFromItsSources`, a `dist` of `packages/core` or `packages/primitives` built from other sources, in a development server or a build you started by hand too, and says to run `vp run -r build`.

For e2e, `vp run e2e list apps/playground/tests/text-input.e2e.ts` loads the config and starts nothing. It must exit 0 and list each test once on each target. `vp run e2e doctor` checks the config and the engines without starting a server, and reports that no model is configured, which the e2e suite intends.

For a server you started by hand, check the URL that start printed:

```bash
curl -sS -o /dev/null -D - "$URL" | grep -iE "^HTTP/1.1 200|^content-security-policy: style-src 'self' 'nonce-"
```

Both lines must show. When a drive fails before any test, the global setup prints `The playground did not start` and what the server printed. Read that output before you drive again.

## Drive

The drive is the playground's Playwright tests, its e2e tests and the StyleX consumer's test, which each feature file names. The repository already holds them, and its rules refuse the screenshots and drive scripts of an earlier skill, so this skill adds no drive script of its own. The tests reach the page through these handles:

- Roles and accessible names from the sections in `apps/playground/src/sections`.
- Names read from the setups modules beside the sections. `tests/rules/playground-verification-conventions.test.ts` refuses a test that writes one of those names itself.
- `opened` as the one navigation. The same rule refuses any other `goto`.
- `inEveryEngine` and `computed` from `tests/support/served-app.ts`, and `openPage` from `apps/playground/tests/support/playground.ts`.
- `stateOf` and `clickTab` from `apps/playground/tests/support/tabs.ts`.
- The engines that `enginesToVerify()` in `scripts/browser-engines.mjs` gives.

An e2e test imports `test` from `apps/playground/tests/support/e2e-playground.ts`. Its `hydrated` fixture opens `/`, waits for hydration and the rest of the document, and fails the test on any console problem that `tests/support/console-recorder.ts` recorded, unless the file overrides `reportsToTheConsole` with that exact report. The test addresses an element by a target from `apps/playground/tests/support/targets.ts`, a role and an accessible name or, for an element with no role, its text. `located` acts on it, `styleOf` reads its computed style from the same element, `expected` gives the value the library's tokens should give, and `committed` fills a field and moves focus away. A test that moves to e2e leaves its Vitest file in the same change. `MIGRATION.md`, generated by `node scripts/write-migration.ts` from the ledger in `scripts/migration`, says which tests moved and which stay.

The drive reads values, never pixels: a computed colour, an attribute, the markup's bytes, a header.

A user path that no test drives is a gap in the drive. The tests sit outside this skill's directory, so fix the gap as a test commit of its own, as step 3 of `open-pull-request` asks, and then name the new test in the feature file.

## Evidence

Run the drive with Vitest's JSON reporter beside the default one:

```bash
vp test <files> --reporter=default --reporter=json --outputFile.json="${TMPDIR:-/tmp}/osechi-verify/verify-playground/<run>/report.json"
```

The report records each test's name, its engine block, its status and its failure message. Each test's name states a user action and the state it leads to, and each assertion compares the value the page shows with the value the promise gives. The tests read side effects beside what is visible: the stored scheme in `localStorage`, the app's own record of the modal, the `Controlled value` and `Held requests` outputs, and the policy header.

An e2e run writes `.e2e/report.json`. A failed e2e test gets `.e2e/results/<test>/trace.md`, and e2e always saves a screenshot of the failed screen beside it. The next run clears `.e2e/results/`, so a proof that must outlive it runs with `--output .e2e/proof/<name>`. Git ignores `.e2e`, and no workflow uploads it.

A pull request that changes a path `features/README.md` lists carries a video of the e2e drive. `ffmpeg -version` must work, because the packer needs a full `ffmpeg` and `ffprobe` on PATH. e2e masks nothing in a video, so keep every secret off the screen while it records. Commit every change to a tracked file before you record, because the packer refuses a report that names no commit or that marks the checkout dirty. e2e counts only tracked files when it marks a checkout dirty, so the packer does not see a new file that you have not added. e2e also leaves the mark out when `git status` does not answer within one second, and the packer accepts a report without the mark. Record the drive into a directory inside the checkout, then pack it:

```bash
vp run build:packages
vp run e2e run <files> --video on --output .e2e/proof/<name>
node scripts/pack-video-evidence.ts .e2e/proof/<name>
```

The packer clears `.e2e/proof/<name>/evidence/` and writes `<target>.mp4` and `<target>.txt` there for each target. The `.txt` file gives one line per test, with the offset where its video starts, and a retried attempt gets a line of its own. A serial group gets one line, with the group's title path, and no line for each member. The packer prints each file with its size and sha256, then `commit <sha7>`, the commit the run recorded.

Put the packed `.mp4` and `.txt` files in one folder, in the place the project's own instructions name for evidence. Then write the line that `videoLine` in `scripts/pull-request-text.ts` begins in `## Verification`, with the printed commit and one https URL of that folder or of an index of it. When the project's instructions name no place for the files, write the line as `not recorded` with that reason.

The video shows only the e2e tests. A test that runs under Vitest (`vp test`) records no video. A run that prints `video segment ... could not be finalized` lost the video of that whole attempt. e2e then reports none of the attempt's segments, so the packer leaves out even the segments that did finish. A serial group runs all its members in one shared session, so a lost segment there loses the video of every member. The group `every step of the model of …` in `apps/playground/tests/tabs.model.e2e.ts` is one. Read `<target>.txt` to see which drives the packed video holds. When the change needs a drive that is missing there, write the line as `not recorded: <reason>` and name that drive in the reason. Once the packed files are in place and the line is written, delete the whole `--output` directory with `rm -r .e2e/proof/<name>`. The packed files are the evidence. Delete it too when the line says `not recorded`.

Only e2e captures the screen, in the screenshot of a failed test and in the video that `--video on` asks for. `tests/rules/script-files.test.ts` refuses every Playwright capture in a script file, and people see the components in the Storybook build that CI uploads.

Keep the Vitest report outside the checkout, under `${TMPDIR:-/tmp}/osechi-verify/verify-playground/<run>/`. No cleanup touches it.

## Cleanup

Nothing that a `vp test` run starts outlives it, because the supervisor stops each server's process group. The e2e runner stops each server that a target started. Stop a server you started with `node scripts/app-server.ts stop playground`, or `stop playground-dev`, at the repository root. It signals only the pid in the server's pidfile, and the supervisor then stops the server's process group. Never kill the supervisor outright: its server would keep running, and `stop` would no longer find it. Leave `dist`, the build and the evidence directory alone.

## Helpers

The skill ships no script. A new drive uses the repository's test support: `opened`, `openPage`, `inEveryEngine`, `computed`, `startServer`, `viteOnAFreePort`, `stateOf` and `clickTab`. A new e2e drive uses `test`, `located` and `committed` from `apps/playground/tests/support/e2e-playground.ts`, and `pressOutside` from `apps/playground/tests/support/press-outside.ts`.
