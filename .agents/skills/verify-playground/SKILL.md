---
name: verify-playground
description: Drives the playground, the repository's consumer app, the way a user and a consumer's code meet it. It drives the production build served by Node and the development build, in Chromium, Firefox and WebKit, through the playground's Playwright tests, and the StyleX consumer for a class StyleX compiles. Use to prove a change a user or a consumer can see on a page, and when a change touches a path that `features/README.md` lists.
---

# Verify the playground

The playground in `apps/playground` is a consumer with no StyleX build setup. It depends on `@stylexjs/stylex` alone and imports the library's built stylesheet. The StyleX consumer in `apps/stylex-consumer` compiles its own StyleX and is a second way into one feature, restyling a component. `features/README.md` maps each feature a user reaches to the tests that drive it.

## Launch

Run the drive unattended, at the repository root:

```bash
vp test <files>
```

1. `tests/support/build-packages.ts` runs `vp run -r build` with `NODE_ENV=production` before any project's global setup.
2. `tests/support/global-setup.ts` starts `node dist/server/node.js` in `apps/playground` through `startServer` in `tests/support/server-process.ts`. It runs under `tests/support/server-supervisor.ts`, with `PORT=0` and `HOST=127.0.0.1`, and gives its address to the tests as `playgroundUrl`.
3. The server is up when `startServer` has read the `http://127.0.0.1:<port>` address the server printed and that address answers, within 20 s.
4. A page is usable, not merely answering, when `opened` in `apps/playground/tests/support/opening.ts` sees `data-hydrated` on `<html>` and the document has finished arriving, both within `hydrationTimeout`, 10 s. It waits for the document because a part the server streams after the mark could move the page under a click. Otherwise it fails with `the page did not become ready` and what the page said.
5. Teardown happens on its own. The supervisor stops the server's process group when the run ends, however it ends, and kills the group 5 s after SIGTERM.

The e2e tests, `apps/playground/tests/**/*.e2e.ts`, run under e2e rather than Vitest. `vp run test:e2e` builds the packages and runs them all. Each target of `e2e.config.ts`, one for each engine, starts `node dist/server/node.js` in `apps/playground` on a port the runner picks, waits until it answers, and stops it after the run.

`apps/playground/tests/dev-diagnostics.test.ts` starts the development server with `vp dev --force` on `viteOnAFreePort` and `NODE_ENV=development`. `apps/stylex-consumer/tests/stylex-consumer.test.ts` starts the StyleX consumer with `vp preview` on `viteOnAFreePort`. Both start through `serveApp` in `tests/support/served-app.ts`, under the same supervisor.

To look at the page yourself, run these in a terminal of your own:

```bash
NODE_ENV=production vp run -r build
cd apps/playground
PORT=0 HOST=127.0.0.1 node ../../tests/support/server-supervisor.ts node dist/server/node.js
```

It prints `http://127.0.0.1:<port>`. The supervisor stops the server when its standard input ends, so keep that terminal open. Ctrl-C stops the supervisor and the server's group. For the development build, run `NODE_ENV=development vp dev --force --host 127.0.0.1 --port 0 --strictPort` in `apps/playground`.

Two runs never meet. Each server takes the port the system gives it, which `tests/concurrent-runs.test.ts` holds. Do not rebuild while a server you started by hand still serves, because both read the same `dist`.

## Doctor

Run this read-only check before the first drive and after any failed drive:

```bash
node --version
node --input-type=module -e 'const { enginesToVerify } = await import("./scripts/browser-engines.mjs"); console.log(enginesToVerify().join(" "))'
```

Node must match `engines` in `package.json`. The second line prints the installed engines. With `CI` set and an engine missing, it throws with the install command, `vp exec playwright install --with-deps <engines>`. A drive always builds first, so the build it drives is always the checkout's own.

For a server you started by hand, check the URL that it printed:

```bash
curl -sS -o /dev/null -D - "$URL" | grep -iE "^HTTP/1.1 200|^content-security-policy: style-src 'self' 'nonce-"
```

Both lines must show. When a drive fails before any test, the global setup prints `The playground did not start` and what the server printed. Read that output before you drive again.

## Drive

The drive is the playground's Playwright tests and the StyleX consumer's test, which each feature file names. The repository already holds them, and its rules refuse the screenshots and drive scripts of an earlier skill, so this skill adds no drive script of its own. The tests reach the page through these handles:

- Roles and accessible names from the sections in `apps/playground/src/sections`.
- Names read from the setups modules beside the sections. `tests/rules/playground-verification-conventions.test.ts` refuses a test that writes one of those names itself.
- `opened` as the one navigation. The same rule refuses any other `goto`.
- `inEveryEngine` and `computed` from `tests/support/served-app.ts`, and `openPage` from `apps/playground/tests/support/playground.ts`.
- `stateOf` and `clickTab` from `apps/playground/tests/support/tabs.ts`.
- The engines that `enginesToVerify()` in `scripts/browser-engines.mjs` gives.

The drive reads values, never pixels: a computed colour, an attribute, the markup's bytes, a header.

A user path that no test drives is a gap in the drive. The tests sit outside this skill's directory, so fix the gap as a test commit of its own, as step 3 of `open-pull-request` asks, and then name the new test in the feature file.

## Evidence

Run the drive with Vitest's JSON reporter beside the default one:

```bash
vp test <files> --reporter=default --reporter=json --outputFile.json="${TMPDIR:-/tmp}/solix-verify/verify-playground/<run>/report.json"
```

The report records each test's name, its engine block, its status and its failure message. Each test's name states a user action and the state it leads to, and each assertion compares the value the page shows with the value the promise gives. The tests read side effects beside what is visible: the stored scheme in `localStorage`, the app's own record of the modal, the `Controlled value` and `Held requests` outputs, and the policy header.

No evidence is an image. `tests/rules/script-files.test.ts` refuses every Playwright capture in a script file, and people see the components in the Storybook build that CI uploads.

Keep the evidence outside the checkout, under `${TMPDIR:-/tmp}/solix-verify/verify-playground/<run>/`. No cleanup touches it.

## Cleanup

Nothing that a `vp test` run starts outlives it, because the supervisor stops each server's process group. To confirm, run `pgrep -af "dist/server/node.js"` and kill nothing by name. For a server you started by hand, stop the supervisor that you started, with Ctrl-C or `kill -INT <its pid>`. The supervisor then stops the group. Leave `dist`, the build and the evidence directory alone.

## Helpers

The skill ships no script. A new drive uses the repository's test support: `opened`, `openPage`, `serveApp`, `inEveryEngine`, `computed`, `startServer`, `viteOnAFreePort`, `stateOf` and `clickTab`.
