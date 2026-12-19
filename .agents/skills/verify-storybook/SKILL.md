---
name: verify-storybook
description: Drives the static build of the repository's Storybook, the one CI uploads for people to read, in Chromium, Firefox and WebKit. It drives the sidebar, a story's preview, the Controls, Interactions and Accessibility panels, and the configurator story and docs page of a component. Use to prove a change people see in Storybook, and when a change touches a path that `features/README.md` lists.
---

# Verify the Storybook interface

`apps/storybook` builds the Storybook that people read on each pull request, from the `storybook` artifact CI uploads. `features/README.md` maps each part of its interface that a reader uses to the test that drives it. Every story also runs as a test under the gates that `verify-story-contract` holds.

## Launch

Run the drive unattended, at the repository root:

```bash
vp run build:packages
vp run e2e:storybook
```

1. `vp run e2e:storybook` runs e2e with `e2e.storybook.config.ts` and builds no package, so build them first.
2. The `staticStorybook` service in `apps/storybook/tests/support/static-storybook-service.ts` runs `vp run build-storybook` in `apps/storybook` within 300 s. That writes `apps/storybook/dist`, which `staticStorybookDirectory` in `apps/storybook/tests/support/test-servers.ts` names. A build that exits other than 0 fails the run.
3. One target for each engine that `enginesToVerify()` in `scripts/browser-engines.mjs` gives serves that directory with `apps/storybook/tests/support/static-file-server.ts`, on a port the runner picks, and logs it to `.e2e/logs/storybook-<engine>.log`.
4. `apps/storybook/tests/storybook-interface.e2e.ts` drives the interface in each engine twice: as it is, and with `requestIdleCallback` and `cancelIdleCallback` removed before the page loads. Add `--target <engine>` for one engine.
5. e2e stops the servers and the service when the run ends.

`vp test apps/storybook/tests/storybook-interface.test.ts` builds the static Storybook under a telemetry collector of its own and holds the package's scripts, the build's telemetry and the docs entries. It opens no browser.

To look at the stories yourself, run `node ../../scripts/app-server.ts start storybook vp exec storybook dev --ci` in `apps/storybook`. It starts the development server under `tests/support/server-supervisor.ts`, in a session of its own, waits until it answers, and prints its address. The supervisor's pid is in `.app-servers/storybook.pid` at the repository root, and the server's output in `.app-servers/storybook.log` beside it. `core.disableTelemetry` in `apps/storybook/.storybook/main.ts` keeps telemetry off there too.

## Doctor

Run this read-only check before the first drive and after any failed drive:

```bash
node --version
node --input-type=module -e 'const { enginesToVerify } = await import("./scripts/browser-engines.mjs"); console.log(enginesToVerify().join(" "))'
```

Node must match `engines` in `package.json`. The second line prints the installed engines. With `CI` set and an engine missing, it throws with the install command. For a development server you started by hand, run `curl -sS -o /dev/null -w "%{http_code}\n" "$URL"` on the URL that start printed, which must print `200`. Build the packages before the drive. `builtFromItsSources` refuses a `dist` of `packages/core` or `packages/primitives` built from other sources, in the static build and in a development server you started by hand, and names the command that rebuilds it: `vp run -r build`.

## Drive

The drive is the interface test, which the repository already holds, so this skill adds no drive script. It reaches the interface through Storybook's own handles:

- The entries `[data-item-id="<id>"]` in the sidebar, with ids from the build's `index.json`.
- The frame `#storybook-preview-iframe` and its root `#storybook-root`.
- The tabs named `Controls`, `Interactions` and `Accessibility`.
- `#control-children` and `#control-variant` on the story `button--default`, and the `data-variant` of the first element in the preview root.
- On `button--configurator` and `button--docs`, the configurator's region `Button configurator`, its `Preview` group, its `Code` region and the switch and field named after each prop.

The drive reads values, never pixels. A reader's path that no test drives is a gap in the drive. Fix it as a test commit of its own, as step 3 of `open-pull-request` asks, and then name the new test in the feature file.

## Evidence

An e2e run writes `.e2e/report.json`, with each test's title, its target, its status and its failure message. A failed test also gets `.e2e/results/<test>/trace.md`, with a screenshot of the failed screen beside it, and the next run clears `.e2e/results/`. Every test of the drive fails on a console error or page error in the interface, through the `consoleClean` fixture of `apps/storybook/tests/support/e2e-storybook.ts`.

A pull request that changes a path `features/README.md` lists writes the line that `videoLine` in `scripts/pull-request-text.ts` begins in `## Verification` for this skill. The video shows only the e2e drive: `docs-entries` runs under Vitest and records none. Check that `ffmpeg -version` works and commit every change to a tracked file. The packer refuses a report that names no commit or that marks the checkout dirty. e2e counts only tracked files when it marks a checkout dirty, and it leaves the mark out when `git status` does not answer within one second. The packer accepts a report without the mark. Record the drive with `vp run e2e run apps/storybook/tests/storybook-interface.e2e.ts --config e2e.storybook.config.ts --video on --output .e2e/proof/<name>`, and pack it with `node scripts/pack-video-evidence.ts .e2e/proof/<name>`. e2e masks nothing in a video, so keep every secret off the screen while it records. Put the packed `.mp4` and `.txt` files in one folder, in the place the project's own instructions name for evidence. The packed `.txt` file gives one line per test with the offset where its video starts, and one line for a serial group's title path, not one for each member. Write the commit that the packer prints and one https URL of that folder or of an index of it in the line. When the project's instructions name no place for the files, the line says `not recorded` with that reason. A run that prints `video segment ... could not be finalized` lost the video of that whole attempt, because e2e then reports none of the attempt's segments. A serial group runs all its members in one shared session, so a lost segment there loses the video of every member. Read `<target>.txt` to see which drives the packed video holds. When the change needs a drive that is missing there, write the line as `not recorded: <reason>` and name that drive in the reason. Once the packed files are in place and the line is written, delete the whole `--output` directory with `rm -r .e2e/proof/<name>`. The packed files are the evidence. Delete it too when the line says `not recorded`.

## Cleanup

e2e stops its static servers and its browsers. Stop a development server you started with `node scripts/app-server.ts stop storybook` at the repository root. It signals only the pid in the server's pidfile, and the supervisor then stops the server's process group. Never kill the supervisor outright: its server would keep running, and `stop` would no longer find it. Leave `apps/storybook/dist` and the packed evidence alone.

## Helpers

The skill ships no script. A new drive uses `interfaceTest`, `openInterface` and `panelText` from `apps/storybook/tests/support/e2e-storybook.ts`, and the `stories` and `docs` that the `staticStorybook` service gives.
