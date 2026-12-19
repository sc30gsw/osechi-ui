---
name: verify-visual-spec
description: Checks the computed look of each component, per part, state, colour scheme and media, against the literal values of the visual reference's tokens and the functional reference's theme, in Chromium, Firefox and WebKit, where an entry that holds must compute the same value and a pending one must fail as its pin says until the parity-gap item it names lands, a spec value the engine cannot take fails as a wrong spec before anything mounts, and an entry fails on any Solid development diagnostic. Use when a change edits a component's styles, a colour, size, radius or motion token, the colour rules, a look spec entry, the reference data, the spec runner or its comparison, or Solid, the Solid plugin, StyleX, Vitest or Playwright.
---

# Verify the visual spec

## The promise

Each component computes the reference's literal look in every state, scheme and media its look spec lists, or the entry fails as its pin says until the gap item it names lands.

Every component that draws a look has a look spec in `packages/core/spec/look/<Component>.ts`, beside the shared looks in `packages/core/spec/look/foundations.ts`, or its section's row in `packages/core/spec/registry` names the gap item that will write it, or says it draws no look of its own. Each entry states one computed style, one key of `lookProperties`, of the root or of the part at `at`, in one state (rest, hover, pressed or focused by the keyboard), in the light or the dark scheme, under the media the entry gives (a viewport width, reduced motion). `looks` in `packages/core/spec/fixtures.ts` builds an entry that holds or waits on a gap item with the pin `differs`.

Every computed value the library is held to against the reference's literal is here, and only here. The function spec holds the DOM, the attributes and the names of the CSS variables, and where one of its entries reads a computed value it never compares it with the reference's literal or with a `--osechi-*` token. A value here is the reference's literal one: the visual reference's colours and statuses and the functional reference's default gradient, from `packages/core/spec/look/reference.ts`, its breakpoints, from `breakpoints` in `packages/core/spec/format.ts`, or a scale's value written out, as the sizes and the radii are.

Only the entry sets its scheme. The host carries it as the library's colour-scheme attribute, and a provider in the fixture gets it as `forceColorScheme`; the type of a look fixture refuses a colour-scheme prop on its provider.

Before anything mounts, the runner reads the entry's value: a value that names a custom property in any case, that the engine does not take for the property, or that computes otherwise in two contexts of different font, colour and size is a `SpecError`, whatever the entry's status. An entry that `holds` then computes, in its state and scheme, what the engine computes for its value: a colour painted over opaque white and over opaque black within 2 of 255 on each channel, and any other property as the same text, as `lookProperties` says. An entry of a variant fixture first requires the root to carry that `data-variant`, so a variant that is not built fails its whole grid as a missing attribute and never passes through another variant's look. After the entry the runner lets go of the pointer and the press, and restores the viewport and the motion it changed.

A pending entry names the gap item that will make it hold and is pinned `differs`, its own property computing another value, or a missing export, part or attribute. Once it matches, it fails with `now holds: mark it holds`. `waiting` in `packages/core/spec/look/Button.ts` is a typed table of the cells of Button's variant grid that wait, each matched by its variant, state and property, any of which it may leave out.

Each entry runs in the same `scope` as a function entry, so it fails when Solid's development build raised a diagnostic while it ran or closed, and the failure names each code.

## The harm when it breaks

A component looks other than the reference, and no check says so.

A variant renders like another, a hover or a pressed state draws nothing, the dark scheme keeps a light colour, or a disabled button looks pressable, and no check says so because each story only looks right to whoever last opened it.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/spec/look` | The look entries, each exported under a name of its own, such as `buttonLook`, and `reference.ts`, the reference's literal values. |
| `packages/core/spec/format.ts`: `describeLook`, `lookProperties`, `held`, `styledChild` | A look entry's type, its test name with every prop its fixture gives, the comparison of each property, and the rule. `styledChild` stands for the child of a component whose child takes a style accessor, as `Transition`'s does: the runner renders it as a `<div>` that reads the accessor, and the entry reads that element. |
| `packages/core/spec/runner.ts`: `runLookSpecs`, `checkLook`, `expected`, `enter` | It mounts each fixture in a host with the entry's scheme, under its media, checks the attribute the entry requires, enters the state with the user's pointer, a held press or the keyboard's Tab, up to twenty stops, waits for every CSS transition to finish, and compares the computed value with the one it read for the entry's value before it mounted. It restores the viewport it read at start. |
| `packages/core/spec/computed.ts`: `sameColour` | The colour comparison on a canvas over white and over black. |
| `packages/core/spec/commands.ts`: `specCommands` | The press held down and the reduced-motion emulation, through Playwright. |
| `packages/core/spec/fixtures.ts`: `fixture`, `unbuilt`, `tabs`, `looks`, `button`, `unbuiltButton`, `group`, `testColours` | The fixtures and the look-entry builder. |
| `packages/core/spec/registry.ts`: `lookSpecs`, `registry` | Every look spec the runner reads, merged from the rows of `packages/core/spec/registry`. |
| `packages/core/spec/registry` | One module per section that owns a function spec, exported as `<section>Rows`, such as `buttonRows`, whose row names the section's look spec, the gap item that will write it, or that it draws none. |
| `packages/core/spec/collected.ts`: `tablesIn`, `merged` | It reads the rows each module of `packages/core/spec/registry` exports under the name its file gives, and merges them, refusing a module without them and a section two modules declare. |
| `packages/core/spec/gaps.ts`: `parityGapItems` | Each gap item a pending look entry or a waiting cell names, merged from `packages/core/spec/gaps`, one module per section. |
| `packages/core/tests/visual-spec.browser.test.ts` | It runs `lookSpecs` through `runLookSpecs`. |
| `packages/core/tests/spec-runner.browser.test.ts` | It holds the runner's rules for a look entry: the value read before mounting, the scheme forced on a provider, and the pointer let go. |
| `packages/core/tests/spec-registry.test.ts` | The registry rule, read from the build, and the unique test names. |
| `packages/core/src` | The styles, tokens and colour rules, built to `packages/core/dist/styles.css`. A token may take a `@media` value beside its default, as the control heights do from 48rem, and the motion tokens `--osechi-duration-*` and `--osechi-ease-*` are probed as `transition-duration` and `transition-timing-function`. |
| `scripts/tokens.ts`, `scripts/expected-values.ts` | The token reader takes a value or `{ default, "@media …": value }`, and the expected value of a token is the one whose condition the page meets. |
| `vite.config.ts` | It defines the `component spec` project in every engine with `specCommands`. |
| `tests/support/solid-diagnostics.ts`: `openSolidDiagnosticsGate`, `solidDevelopmentBuildLoaded` | The gate the runner reads Solid's diagnostics through. |
| `scripts/browser-instances.ts`: `browserInEveryEngine` | The engines the project runs in. |
| `solid-js`, `@solidjs/web`, `@solidjs/vite-plugin`, `@stylexjs/stylex`, `vite-plus`, `@vitest/browser-playwright` and `playwright` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-visual-spec --run
```

It takes about a minute with all three engines installed, most of it the build every run starts with. With `CI` set, all three engines must be installed.

## The tool and why

No tool proves what a browser paints, so this is not a proof. Each entry reads the engine's own computed style in its real state, entered the way a user enters it, and compares it with what the same engine computes for the reference's value, so the comparison does not depend on how an engine writes a colour or a length. A screenshot would also compare pixels the spec does not name, so the check reads values instead.

## What a pass covers

- Every entry of `lookSpecs`, one test each, in each installed engine, with no Solid development diagnostic raised while it ran or closed: the shared looks of `packages/core/spec/look/foundations.ts` and the look of each component that `registry` gives one. `node scripts/spec-ledger.ts` prints each entry with its status.

## What a pass does not cover

- Pseudo-elements, and looks the spec does not name.
- Touch and forced colours.
- Whether a pending entry's expected value is the reference's: a reviewer reads it against the token when it is written.
- Firefox and WebKit where they are not installed.

## Reading a failure

- **`<property>: expected <value>, computed <probe>; it is <actual>`.** The part computes another value than the reference's. For an entry that holds that is a regression of the look.
- **`data-variant="<variant>" is not on it`.** The variant is not built, or falls back to another.
- **`now holds: mark it holds`.** The look landed. If the component draws it on purpose, mark the entry `"holds"`.
- **`Solid raised …`.** Mounting the fixture, or entering its state, made Solid's development build raise a diagnostic. The message names the code; read it in the `reactivity-diagnostics` skill.
- **`SpecError`.** The spec is wrong; its message says how: a value that names a custom property, one the engine does not take, one that follows its context, a colour the canvas cannot paint, or a part the keyboard does not reach.

## When the change is intended

- A look lands: run the check, and mark each entry that fails with `now holds` as `"holds"`, or delete its row of `waiting`.
- The reference changes a value: change it in `packages/core/spec/look/reference.ts` before you change the component.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-visual-spec --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
