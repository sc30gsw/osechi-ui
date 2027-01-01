---
name: verify-component-spec
description: Checks every entry of the written function spec of the shared foundations and of each component against the built library in Chromium, Firefox and WebKit, where an entry that holds must pass and a pending one must fail as its pin says until the parity-gap item it names lands, that an entry fails on any Solid development diagnostic, that the types of the spec refuse its illegal states, and that the spec registry names every exported component, every waited-on gap item, and every listed prop, part, variable and export. An entry holds only a stateless fact; behaviour over time is a formal model's to specify. Use when a change adds or edits a component, a spec entry, the spec format, its runner, its registry or its shared suite, the component spec project, or Solid, the Solid plugin, Vitest, Playwright or axe-core.
---

# Verify the component spec

## The promise

Each stateless fact of the functional reference holds in the built library, or its entry fails as its pin says until the gap item it names lands.

Every component has a written function spec, or the registry names the section whose spec covers it, with `coveredBy`, or the parity-gap item that will write it. A spec is data: a `reference`, which lists the reference's props, parts, CSS variables and exports, and a list of `entries`. A later component's spec adds a module of that data, a module of its rows in `packages/core/spec/registry`, and a module of its gap items in `packages/core/spec/gaps` when an entry waits on one.

Each entry states one stateless promise of the functional reference, which the library matches exactly (Q166, Q209). Its `about` names the prop, part, variable or export of the reference that it promises, a shared promise, or every part, and the type takes no name the reference does not list. A fixture's props are typed by the built component's own props, and a prop the build does not take yet goes in `unbuilt`. Each entry is checked by assertions on its rendered fixture. An owner's decision is an entry of its component's spec, tagged `decision`.

A model under `formal/` specifies behaviour across user actions, or a state that changes over time, so no entry checks it. Each such behaviour is an item of `behaviourGapItems` in `packages/core/spec/gaps.ts`, waiting for a model or naming the formal skill that specifies it, such as `verify-formal-button-states`. `Rendered` gives an entry no user events. An entry may state one run of a component whose props change, by changing its fixture with `update`, taking it off the page with `leave` and waiting for what follows, as the entries of `Transition` do; the model still specifies every order of the steps.

A function entry may read a computed value. Every value compared with the reference's literal is in the look spec, which `.agents/skills/verify-visual-spec` covers, the `lg` end of the size and radius scales among them.

Each entry carries a `status`:

- `"holds"`: the check passes against the built library, and must keep passing.
- `{ until, fails }`: `until` is a key of `parityGapItems` in `packages/core/spec/gaps.ts`, and `fails` is the pin of today's failure. A pin is the start of an assertion's message, `label: expected …`, with the label that the check gave `expect`, or a missing export, part or attribute, `{ export }`, `{ of, part }` or `{ attribute, value }`, which the runner raises when the build lacks it. The check must fail today as pinned. Once it passes, the entry fails with `now holds: mark it holds`. If it fails another way, the entry fails and shows both.

A `SpecError` says the spec itself is wrong: a pin with a blank label, a value the engine does not take, a value that names a custom property, one that computes otherwise in another context, a canvas that cannot paint a colour, a keyboard that does not reach the part, a stylesheet that does not load, an update that renders another root element, or Solid's production build. `held` fails an entry on it whatever its status, so a wrong spec never counts as a pending feature.

Each entry runs in the `scope` of `specTest`, which owns everything the entry makes. The fixture's props sit in a shallow store: `update` changes a prop, and each value reaches the component as a consumer's JSX would pass it. The entry fails when Solid's development build raised a diagnostic while it ran or closed, and the failure names each code. The gate that scope opens is exclusive, so entries under it run one at a time and a test may allow a diagnostic it raises on purpose.

`sharedSuite` in `packages/core/spec/shared.ts` gives each component whose spec calls it the shared promises of the reference's system-props and Styles API suites that no other check holds: parts against stable part classes, `mod`, `variant` and `size` as data attributes, `mod` over each data attribute on the root, `vars`, `attributes`, `classes` and `styles` as functions, `style` as a list merged in order and as a function, `renderRoot` given the root's props, the static `classes` and `varsResolver`, `extend` and `withProps`, and a theme's component defaults and classes. A component gives its fixture and its `statuses`, a map from every shared promise its reference takes to `"holds"` or the gap item it waits on. `vars` and `static varsResolver` are taken only by a reference that lists variables. A component whose reference lists variables and has no such static, such as `SimpleGrid`, gives `varsResolver: false`. `packages/core/tests/vars-resolver.test.ts` holds each static to the variables its component writes. `packages/core/tests/vars-resolver.browser.test.tsx` holds the colours each static gives to the ones its component paints. A component the reference builds without its factory, such as `Box`, gives `factory: false` and takes no status for the static `classes` and `varsResolver`, `extend` and `withProps`, or a theme's component defaults and classes. The class, the other attributes, `classes` and `styles` as records, `unstyled`, `style` as an object, `component`, the style props, the ref, the id and the hiding props are held by `verify-component-contract` and the playground's consumer e2e test, so the suite leaves them out.

The reference's Button suite is ported into the entries of `packages/core/spec/Button.ts`. Its focus and click tests are behaviour, so they are items of `behaviourGapItems`.

## The harm when it breaks

Nobody can tell which features of the reference a component still lacks.

A component ships without a feature of the reference and nothing says so, or a feature lands and the spec still calls it missing, so nobody knows what parity is left. A pending entry that fails for a reason other than the missing feature would hide that its check never tested the feature. A reactive mistake that Solid reports only in development ships with a spec that calls it done.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/spec/*.ts` | The spec modules. Each function spec is one of them, the shared foundations' in `foundations.ts` and each component's in `<Component>.ts`, exported under a name of its own, such as `buttonSpec`. The registry names the step that completes Modal's and OsechiProvider's. The table below covers the others. |
| `packages/core/tests/component-spec.browser.test.ts` | It runs `functionSpecs` through `runFunctionSpecs`. |
| `scripts/component-parts.ts`: `partPatterns`, `specSections` and `scripts/story-files.ts`: `partsOf` | They share the sections out into runs by the name of their module in `packages/core/spec/registry`. A section without a module of its own is in the first run, so none is left out. |
| `packages/core/tests/spec-runner.browser.test.ts` | It holds each rule of the runner, the diagnostics gate among them, in every engine. |
| `packages/core/tests/spec-format.test.ts` | It holds `held` to the rule. |
| `packages/core/tests/spec-types.test.ts` | It holds the refusals of the types, which `vp check` runs. |
| `packages/core/tests/spec-registry.test.ts` | It holds the registry to the build, to every gap item both ways, each augmentation of the collected interfaces to the folder its collector's glob reads, each written spec to its reference's lists, and each document to unique test names. |
| `scripts/spec-ledger.ts` and `tests/spec-ledger.test.ts` | It prints the release of the visual reference the look values were read from, then every entry and every behaviour gap item, one line each, with its section, its test name, its status and, for an entry that has one, its contract id, loading the registry and the gap items through Vite's module runner; the test runs it under plain Node and finds a known function, look and behaviour line. |
| `packages/core/tests/built-library.ts`: `componentExports` | The components the build exports. |
| `tests/support/solid-diagnostics.ts`: `openSolidDiagnosticsGate`, `solidDevelopmentBuildLoaded` | The gate the runner reads Solid's diagnostics through. |
| `tests/support/browser-gates.ts`: `wcag2AAndAATags`; `tests/support/contrast-exceptions.ts`: `colorContrastRule`; `tests/support/contrast-exceptions`, `tests/support/contrast-parts.ts`, `tests/support/contrast-rule.ts` | The WCAG 2 A and AA tags the runner's axe scan runs, and the colour-contrast rule it configures, which leaves out the text a contrast exception without `checkedByAxe` names, except one whose selector has a pseudo-class that axe cannot read. |
| `packages/core/src` | The components under spec, built to `packages/core/dist`. |
| `packages/animated/src` | The components of the animated package under spec, built to `packages/animated/dist`. |
| `packages/dates/src` | The components of the dates package under spec, built to `packages/dates/dist`. |
| `vite.config.ts` | It defines the `component spec` project, rooted at `packages/core`, in every engine with `specCommands`, with `solid({ refresh: false })` and not extending the root config. |
| `scripts/lint/settings/restricted-imports.ts` | It holds the lint rules of the spec modules' imports, which keep `packages/core/spec/look/reference.ts` out of function spec documents and Node spec modules and keep `packages/core/tests/built-library.ts` out of the spec runner. |
| `tests/rules/spec-lint-boundaries.test.ts`, with `tests/support/temporary-tree.ts`, `tests/support/test-runner-environment.ts` and `scripts/repository.ts` | It plants imports at real repository paths inside `inTemporaryTree` under every boundary of `no-restricted-imports`, in the `#/` spelling, the relative one and the sibling one, and holds that each boundary refuses them the same way, that every override is reached, that only the program openers' overrides drop the one that refuses `openProgram`, and that no function spec document or `packages/core/spec/shared.ts` names a `--osechi-*` token. It lints with the test runner's variables cleared via `withoutTestRunnerVariables`, so the probes are linted the way the repository lints without touching the working tree. |
| `scripts/browser-instances.ts`: `browserInEveryEngine` | The engines the project runs in. |
| `solid-js`, `@solidjs/web`, `@solidjs/vite-plugin`, `vite-plus`, `@vitest/browser-playwright`, `playwright` and `axe-core` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

The checks assume this of the other modules of the spec:

| Spec module | What the checks assume about it |
| --- | --- |
| `packages/core/spec/format.ts`: `held`, `nowHolds`, `givenProps`, `linkRoot`, `directionReader`, `breakpoints` | The types of a reference, an entry, a fixture, a status and a pin, which refuse a status that holds with a gap item, an unknown gap item, a pin with no label, a name the reference does not list, a prop the built component does not take outside `unbuilt`, and `Rendered` user events; the rule, `held`, which matches a failure by who raised it; `linkRoot`, the stand-in a fixture gives `renderRoot`; `directionReader`, the child that reads `createDirection`; `Reread`, a prop whose expression gives the same value again at every update; `pageDir`, the `dir` a fixture gives `<html>`; and `breakpoints`, the viewport widths a look entry names. |
| `packages/core/spec/gaps.ts`: `parityGapItems`, `behaviourGapItems` | Each gap item an entry or the registry waits on, keyed `<section> <n>` for the n-th check to write first of a section of the parity audit, its section `foundations`, `ColorTheme`, a hook of `hookSections`, which lists each hook with a spec of its own, or a component, or `step <n>` for a step of the audit's order; and each behaviour that no entry checks, keyed the same way, with what specifies it. Both are merged from `packages/core/spec/gaps`, one module per section, which adds its items to `ParityGapItems` and `BehaviourGapItems` by module augmentation, so `GapItem` names exactly the items there. |
| `packages/core/spec/gaps` | The gap items of each section, exported as `<section>Gaps`, such as `buttonGaps`. |
| `packages/core/spec/collected.ts`: `tablesIn`, `merged` | It reads the table each module of a folder exports under the name its file gives, and merges them, refusing a module without it and a key two modules declare. |
| `packages/core/spec/registry.ts`: `registry`, `functionSpecs`, `lookSpecs` | One row per section, merged from `packages/core/spec/registry`, whose modules add their rows to `Registry` by module augmentation, so the type of `registry` is exhaustive over the shared foundations, the colours and theme functions, the hooks of `hookSections` and the library's components. |
| `packages/core/spec/registry` | One module per section that owns a function spec, exported as `<section>Rows`, such as `buttonRows`, with that section's row and the rows of the sections its spec covers. |
| `packages/core/spec/shared.ts`: `sharedSuite`, `stylePropEntries` | The shared promises and their checks, and the entries that give each style prop to a component's root. |
| `packages/core/spec/fixtures.ts`: `fixture`, `unbuilt`, `tabs`, `modal`, `button`, `unbuiltButton`, `group`, `buttonLabel`, `testColours`, `computed`, `hidden`, `breakpointPixels`, `elementRoot` | The fixtures, test colours and readers the specs share. |
| `packages/core/spec/runner.ts`: `runFunctionSpecs`, `mount`, `runCleanups`, `resolveProps`, `specTest` | It imports every built component library and links its stylesheet once, both through `tests/support/built-libraries.ts`, takes the stable-class and panel-motion modules from `packages/core/dist`, refuses Solid's production build, opens Solid's diagnostics gate for each entry, turns reduced motion or forced colours on for an entry whose `media` asks for it, resolves each fixture before it mounts it in a host that carries the library's colour-scheme attribute, and gives a check the root, the parts by their stable class, the classes of a panel's motion, a reactive `update`, `beside`, which renders another fixture in the same host and gives its own `update` and `unmount`, for a component that draws nothing where it stands, `atWidth`, which runs a check at a viewport width and then gives back the width it found, `leave`, which takes the fixture off the page, the exports and an axe scan with every WCAG 2 A and AA tag. `resolveProps` turns `linkRoot` into a root that hands its props to Solid's `spread`, and `specTest` runs a test in a scope that holds Solid's exclusive diagnostics gate and runs its cleanups and reads the gate in a `finally`, so a test that throws still has both. |
| `packages/core/spec/commands.ts`: `specCommands` | The browser commands that hold a press down, emulate reduced motion, forced colours and a colour scheme, and read the looks and the target sizes of controls on a touch screen, through Playwright. |
| `packages/core/spec/runner.ts`: `mount` | For a fixture with `pageDir`, it writes that direction on `<html>` and puts the earlier `dir` back when the entry ends. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-component-spec --run
```

The first run holds the runner, the format, the types, the registry and the lint boundaries. The next runs play the entries of `functionSpecs`, shared out by section with `partPatterns` of `scripts/component-parts.ts`, so that more sections make more runs and not longer ones. With `CI` set, all three engines must be installed. The last run is `vp check`, which runs the type tests.

## The tool and why

No model checker runs on a rendered component, so this is not a proof. Each entry is one concrete check against the built library in a real engine, the way the reference's own suites check it. The rule is plain code, `held`, which its own test holds on every case, and the illegal states are types the compiler refuses. Behaviour over time has its own tool, a model under `formal/`, whose state graph a browser test replays.

## What a pass covers

- Every entry of `functionSpecs`, one test each, in each installed engine, with no Solid development diagnostic raised while it ran or closed. The run's report lists them under the spec's name. `node scripts/spec-ledger.ts` prints each entry with its status, and each behaviour gap item.
- Each rule of the runner, in each installed engine.
- That the registry names every exported component, that every parity-gap item is waited on and no behaviour gap item is one of them, that every prop, part, variable and export a written spec lists is promised, and that no two entries of a document share a test name.

## What a pass does not cover

- Behaviour over time: a click, a key, focus that moves, or a state an action changes. A model under `formal/` specifies it, and `node scripts/spec-ledger.ts` lists each behaviour still waiting for one. No check refuses an entry that calls a DOM method, such as `click`, on what it renders.
- A shared promise on a component whose spec does not call `sharedSuite`, such as `Tabs`. No check requires a spec to call it.
- Whether a pin names the feature: it pins today's failure, which a reviewer reads when the entry is written.
- A public prop that no reference lists. The coverage rule reads the reference, not the component's type.
- A spec module that no module of `packages/core/spec/registry` imports. Fallow's audit, in the `fallow` job of the `Pull request` workflow, reports it as an unused file.
- The look. `.agents/skills/verify-visual-spec` covers it.
- Firefox and WebKit where they are not installed.

## Reading a failure

- **`now holds: mark it holds`.** The feature the entry waited for landed, or the check passes for another reason. Read the check against the code; if the feature is there, mark the entry `"holds"`.
- **`is pending until … and fails, but not with …`.** The check fails another way than its pin: the fixture, the assertion or the component changed. Read the second message.
- **`Solid raised …`.** The entry, or a cleanup it deferred, made Solid's development build raise a diagnostic. The message names the code; read it in the `reactivity-diagnostics` skill.
- **`SpecError`.** The spec is wrong; its message says how.
- **An entry that holds fails.** A regression, unless the entry is wrong. The message names the assertion's label.
- **A registry failure.** Its message names the component, the gap item or the name to add or remove.
- **`vp check` refuses a spec.** A status, pin, `about` or fixture prop that the types refuse; the error names the field.

## When the change is intended

- A feature lands: run the check, and mark each entry that fails with `now holds` as `"holds"`.
- A component gets its spec: write `packages/core/spec/<Component>.ts` with its `reference` and `entries`, give it `sharedSuite` with its fixture and its `statuses`, and set its row, with a row for each member its spec covers, in `packages/core/spec/registry/<Component>.ts`.
- A behaviour lands in a model under `formal/`: delete its item from its section's module in `packages/core/spec/gaps`.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-component-spec --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
