---
name: verify-storybook
description: Drives the static build of the repository's Storybook, the one CI uploads for people to read, in Chromium, Firefox and WebKit. It drives the sidebar, a story's preview, the Controls, Interactions and Accessibility panels, and the configurator story and docs page of a component. Use to prove a change people see in Storybook, and when a change touches a path that `features/README.md` lists.
---

# Verify the Storybook interface

`apps/storybook` builds the Storybook that people read on each pull request, from the `storybook` artifact CI uploads. `features/README.md` maps each part of its interface that a reader uses to the test that drives it. Every story also runs as a test under the gates that `verify-story-contract` holds.

## Launch

Run the drive unattended, at the repository root:

```bash
vp test apps/storybook/tests/storybook-interface.test.ts
```

1. The root config builds the packages before any project's global setup.
2. The test runs `vp run build-storybook` in `apps/storybook` under a telemetry collector, within 300 s. That writes `apps/storybook/dist`, which `staticStorybookDirectory` in `apps/storybook/tests/support/test-servers.ts` names.
3. The build is ready when it exits 0 and its `index.json` lists stories.
4. `serveDirectory` in `apps/storybook/tests/support/static-server.ts` serves the directory on a port the system gives.
5. The test drives the interface in each engine twice: as it is, and with `requestIdleCallback` and `cancelIdleCallback` removed before the page loads.
6. Teardown is the test's own `afterAll`, which closes the static server and the browsers.

To look at the stories yourself, run `node ../../scripts/app-server.ts start storybook vp exec storybook dev --ci` in `apps/storybook`. It starts the development server under `tests/support/server-supervisor.ts`, in a session of its own, waits until it answers, and prints its address. The supervisor's pid is in `.app-servers/storybook.pid` at the repository root, and the server's output in `.app-servers/storybook.log` beside it. `core.disableTelemetry` in `apps/storybook/.storybook/main.ts` keeps telemetry off there too.

## Doctor

Run this read-only check before the first drive and after any failed drive:

```bash
node --version
node --input-type=module -e 'const { enginesToVerify } = await import("./scripts/browser-engines.mjs"); console.log(enginesToVerify().join(" "))'
```

Node must match `engines` in `package.json`. The second line prints the installed engines. With `CI` set and an engine missing, it throws with the install command. For a development server you started by hand, run `curl -sS -o /dev/null -w "%{http_code}\n" "$URL"` on the URL that start printed, which must print `200`. Every test project builds the packages before its own setup, and `builtFromItsSources` refuses a `dist` of `packages/core` or `packages/primitives` built from other sources, in a development server you started by hand too, with the command that rebuilds it: `vp run -r build`.

## Drive

The drive is the interface test, which the repository already holds, so this skill adds no drive script. It reaches the interface through Storybook's own handles:

- The entries `[data-item-id="<id>"]` in the sidebar, with ids from the build's `index.json`.
- The frame `#storybook-preview-iframe` and its root `#storybook-root`.
- The tabs named `Controls`, `Interactions` and `Accessibility`.
- `#control-children` and `#control-variant` on the story `button--default`, and the preview root's `data-variant`.
- On `button--configurator` and `button--docs`, the configurator's region `Button configurator`, its `Preview` group, its `Code` region and the switch and field named after each prop.

The drive reads values, never pixels. A reader's path that no test drives is a gap in the drive. Fix it as a test commit of its own, as step 3 of `open-pull-request` asks, and then name the new test in the feature file.

## Evidence

Run the drive with Vitest's JSON reporter beside the default one:

```bash
vp test apps/storybook/tests/storybook-interface.test.ts --reporter=default --reporter=json --outputFile.json="${TMPDIR:-/tmp}/osechi-verify/verify-storybook/<run>/report.json"
```

The report records each test's name, its engine and interface block, its status and its failure message. The test also fails on any console error in the interface and on any request that reaches the telemetry collector. No evidence is an image. Keep the evidence outside the checkout, under `${TMPDIR:-/tmp}/osechi-verify/verify-storybook/<run>/`. No cleanup touches it.

A pull request that changes a path `features/README.md` lists writes the line that `videoLine` in `scripts/pull-request-text.ts` begins in `## Verification` for this skill. A test that runs under Vitest (`vp test`) records no video, and this drive is one Vitest test, so today that line says `not recorded: its drive runs under Vitest`. This changes when the interface test moves to e2e. Then check that `ffmpeg -version` works and commit every change to a tracked file. The packer refuses a report that names no commit or that marks the checkout dirty. e2e counts only tracked files when it marks a checkout dirty, and it leaves the mark out when `git status` does not answer within one second. The packer accepts a report without the mark. Record the drive with `vp run e2e run <files> --video on --output .e2e/proof/<name>`, and pack it with `node scripts/pack-video-evidence.ts .e2e/proof/<name>`. e2e masks nothing in a video, so keep every secret off the screen while it records. Put the packed `.mp4` and `.txt` files in one folder, in the place the project's own instructions name for evidence. The packed `.txt` file gives one line per test with the offset where its video starts, and one line for a serial group's title path, not one for each member. Write the commit that the packer prints and one https URL of that folder or of an index of it in the line. When the project's instructions name no place for the files, the line says `not recorded` with that reason. A run that prints `video segment ... could not be finalized` lost the video of that whole attempt, because e2e then reports none of the attempt's segments. A serial group runs all its members in one shared session, so a lost segment there loses the video of every member. Read `<target>.txt` to see which drives the packed video holds. When the change needs a drive that is missing there, write the line as `not recorded: <reason>` and name that drive in the reason. Once the packed files are in place and the line is written, delete the whole `--output` directory with `rm -r .e2e/proof/<name>`. The packed files are the evidence. Delete it too when the line says `not recorded`.

## Cleanup

The test closes its static server and its browsers. Stop a development server you started with `node scripts/app-server.ts stop storybook` at the repository root. It signals only the pid in the server's pidfile, and the supervisor then stops the server's process group. Never kill the supervisor outright: its server would keep running, and `stop` would no longer find it. Leave `apps/storybook/dist` and the evidence directory alone.

## Helpers

The skill ships no script. A new drive uses `serveDirectory`, `collectTelemetry` and `inEveryEngine`.
