---
name: verify-story-contract
description: Checks that `vp run verify` runs every story Storybook indexes as a test in Chromium, Firefox and WebKit, that every component the library exports has such a story, that every public prop of each component has the control its type gives in that story's meta, generated through the type checker and adding no arg, that a story fails on its play function, on axe's WCAG 2 A and AA rules, on Solid's development diagnostics and on any change to the project's accessibility settings, that each gate fails a broken story for its own reason, and that the static build and the broken-story runs send no telemetry. Use when a change adds or edits a component or a story, touches `apps/storybook` or the test listing, or changes Storybook, its Solid framework, its addons, Solid, the Solid plugin, axe-core or Playwright.
---

# Verify the story contract

## The promise

Every component the library exports has stories that run as tests under the play, accessibility and diagnostics gates, with a generated control for every public prop.

`apps/storybook` is a private workspace package that consumes `@osechi/core` the way a consumer does, from its build and its stylesheet. Where the stories live is written once, in `apps/storybook/.storybook/main.ts`. `checks.ts` runs the files git tracks that its `stories` globs match, as `storyFiles` in `scripts/story-files.ts` lists them, and `apps/storybook/tests/stories-in-verify.test.ts` holds that list equal to the files of Storybook's own index of that configuration.

**Coverage.** The components the library exports are the exports of its built entry that return a JSX element: every built component, `OsechiProvider`, `ColorSchemeScript` and `Transition`. Each is the component of the default export of at least one story file Storybook indexes, a static member that holds a part, such as `Grid.Col`, standing for the part.

**Controls.** Every public prop of every exported component has, in the meta of each story file of that component, the control its type gives, from `argTypesOf` of `virtual:story-controls`. A public prop is a property of the component's props declared in the library's source whose type holds a value other than `undefined` and `null`. `tests/rules/component-props.test.ts` holds which control each type gives. The type checker refuses a meta whose controls are missing, written by hand or name a prop the component lacks. No story hides a control, and the controls add no arg, so every gate runs a story on its own args. Each control carries the prop's doc comment as its description, and none for a prop without one, since a prop needs no doc comment (Q163). Its default is the literal that `defaultsOf<Props>()({ … })` gives, the one place a default comes from.

**The stories are each component's specification.** Every own prop of a component is received by that component mounted in the canvas of one of its stories. The props every element component shares are shown once, in `apps/storybook/src/CommonProps.stories.tsx`. Every value of a closed union of literals is received by a mount, side by side in a story made by `everyValueOf` where the values look different. Every prop with behaviour, and every value of a closed one, is played: the story passed, and its play function threw when the story ran again with the substitute its type gives read in its place, while the story passed as written right before and right after. The substitute is the next literal of a closed union, a no-op for a callback, and `null` where the type takes `null`. So a trivially true matcher plays nothing. The runs with a substitute happen in Chromium's light stories project only, to bound the time they take.

**Every value looks different.** A story `everyValueOf` makes renders its component once per value and compares the computed style of every element and generated pseudo-element in each container, custom properties left out, or another observation the story names. It fails for values observed alike that no group in force joins, a group whose values are observed apart, and a group no longer needed. A group's `because` says why its values render alike: by design, in some engines, in the project's scheme, while the system prefers a scheme, at the story's viewport, or open until a follow-up that will make them differ.

**Gates.** A story fails when its play function fails, when axe finds a violation of a rule that axe tags WCAG 2 A or AA and enables by default, target size included, and when Solid's development build reports a diagnostic while the story renders or plays, or after the story before it ended. It fails when the page's `color-scheme` is not the scheme its project provides, and when it changes the project's accessibility parameters, turns on the `a11y.manual` or `ghostStories` global, or renders into a selector the accessibility addon leaves out of its scan. axe leaves four rules that carry WCAG 2 A or AA tags out of a tag filter because it also tags them experimental, so they do not run. The broken stories in `apps/storybook/fixtures/Broken.stories.tsx` prove each gate bites: in one run of all of them per engine, each but the one that passes fails for its own reason and for no other's.

**Build and telemetry.** The scripts of the package are the ones its tests run, and its static build succeeds. On each pull request, once `vp run verify` passes, CI uploads the build as the `storybook` artifact. `verify-storybook` holds how that build's interface behaves. The manager entry adds `requestIdleCallback` and `cancelIdleCallback` where the engine has none, and the revisit "Storybook's idle-callback workaround" in `ROADMAP.md` says why. `core.disableTelemetry` in `apps/storybook/.storybook/main.ts` turns Storybook's telemetry off, and the static build and the broken-story runs send nothing to a collector of the tests' own.

## The harm when it breaks

A component, a prop or an accessibility regression reaches users with no story and no gate that shows it.

A component ships with no story, so no one sees its states and no gate runs on it. A prop has no control, or a control names a prop that is gone, so the panel no longer shows the component's specification. A control that adds an arg changes what every gate checks without any story saying so. A story that quietly leaves the run, or turns its accessibility check off, hides the regression it was written to catch. An accessibility regression, such as a control with no name or a target too small to hit, reaches users unnoticed. A reactive mistake that Solid reports only in development ships silently. A gate that stops biting turns every story green while checking nothing. Storybook's interface stops loading for the people who review components. A build reports usage to a third party without the owner's consent.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `scripts/story-files.ts`: `storyFiles` | The story files `checks.ts` runs in the stories projects: every file git tracks that the `stories` globs of `apps/storybook/.storybook/main.ts` match, which `apps/storybook/tests/stories-in-verify.test.ts` holds to Storybook's index. A story file git does not track is not run. |
| `apps/storybook/src` | Story files whose default export names a component export, or the static member that holds a part, as `component`, sets `argTypes: argTypesOf(component)` from `virtual:story-controls`, `satisfies ComponentMeta<typeof component>`, and types its stories `ComponentStory<typeof meta>`. Each story file of a component exports `Configurator`, which `configuratorOf(meta)` makes, first, so it is the file's first story and its docs page's primary one. A play function uses the user-event and expect that `storybook/test` gives, so it runs in the interface as well as in the tests. |
| `apps/storybook/.storybook/manager.ts` | It adds `requestIdleCallback` and `cancelIdleCallback`, on a timer, only where the engine has no `requestIdleCallback`. |
| `apps/storybook/accessibility-scan.ts` | The selectors the accessibility addon leaves out of its scan and the globals it reads to skip it, which the preview refuses and `apps/storybook/tests/accessibility-scan.test.ts` compares with the addon's built files. |
| `apps/storybook/.storybook/main.ts` | The stories glob, the one place the stories live; the Solid framework with docgen off; the accessibility, docs and Vitest addons; `core.disableTelemetry: true`; and `viteFinal`, which adds `storyControls`. |
| `scripts/component-props.ts`: `libraryComponentProps`, `componentPropsOf`, `componentsIn`, `forgetComponentProps`, `librarySourcesOf`, `openLibraryProgram`, `exportsReturningAJsxElement`, `defaultsGivenIn`, `nodesHoldingDefaults`, `isWithDefaults` | The public props of each export that returns a JSX element, read from a given checker program over `packages/core/src/index.ts` or another entry, with a style prop's description from its table row and each default from the type of the `Defaults` at each `withDefaults` call of `parts.ts` that merges into the component's first parameter, itself or in a library function it passes that parameter to: the brand member of the `Defaults` alias in `parts.ts`, found by its declaration, gives the props type, whose property declarations take the defaults, and the values, each of which must be one literal; `nodesHoldingDefaults` keeps, of the nodes it is given, those whose type carries that brand; the plugin keeps them until a source file changes, and forgetting does nothing before anything was resolved. |
| `scripts/syntax/props.ts`: `propsOfComponent`, `literalTypeAt`, `brandedValuesAt`, `nodesOfBrandedType` | A prop on any call signature, declared outside an installed package and holding a value other than `undefined` and `null`, with a type parameter read as its constraint; its control, its closed values, its member kinds, its doc comment through `getDocumentationCommentOfSymbol`, and its default, from the map `scripts/component-props.ts` gives it, which reads it with `brandedValuesAt`: from the type at a node, the props and values members of the brand property a predicate names by its declaration, and each value's literal and the declarations of its prop; and the substitute its type gives a story's run that tests its play: another of its literals for a closed union, for a callback or an object of callbacks a no-op of its type, whose call returns nothing where its return type takes `undefined` and a no-op where it returns a callback, and `null` for another type that takes `null`. |
| `scripts/story-controls.ts`: `storyControls`, `argTypesOfEachComponent`, `specsOfEachComponent` | The plugin watches every source file of the library, so a change to one forgets the resolved props, re-reads the file and invalidates the module it serves, and a hot update reaches the stories that import it. It serves `virtual:story-controls`, whose `argTypesOf` finds a component by identity among the exports of `@osechi/core` resolved from the Storybook app, and whose argTypes carry a control, the options of a select, the description, the default, the type and the category, and no action. Its `specOf` gives the configurator the same props, in the same order, with the same control, options, type, description, requirement and default, and the facts the configurator draws from, and `sceneOf` and `exportNameOf` its scene and the name the code imports. |
| `packages/core/src/parts.ts`: `defaultsOf`, `withDefaults`, `Defaults`, `WithDefaults`, `DefaultValues` | A component's defaults: `defaultsOf<Props>()({ … })` makes a `Defaults` whose brand member names the props type and the values, which the controls read; its `DefaultsFor` refuses a `ControlledProps` key, a key that is not a prop and a value that is not one literal of the prop's type, and `withDefaults` takes only a `Defaults` whose values are each one literal, fills a prop given as `undefined` or `null`, and is the only call whose first argument the controls read. |
| `packages/core/src/index.ts` and `packages/core/src/style-prop-table.ts` | The entry whose exports are the components, and the style-prop and visibility rows a style prop's description is read from. |
| `packages/core/tests/defaults.test.ts`, `tests/rules/component-props.test.ts` and `scripts/syntax/program.ts`: `openProgram`, `virtualFile` | The type tests of the refusals of `defaultsOf` and `withDefaults`, which `vp check` runs; the probe components of the controls, descriptions, defaults and behaviour tests, opened as virtual files in a checker program; and the one-declaration test, which runs `openSpecProgram()` over the library itself. |
| `scripts/browser-engines.mjs` and `packages/core/tests/token-contrast.test.ts` | The engines the stories projects run in, and the test that holds the contrast exceptions the accessibility rule takes. |
| `scripts/source-digest.ts`: `digestOf`, `buildInputsOf`, `buildWithASourceDigest`, `assertBuiltFromItsSources`, `builtFromItsSources`, `consumedLibraries`, `staleBuild`; `scripts/dist-specifiers.ts`: `compiledSourcesOf`; `packages/core/build.mjs`; `packages/primitives/build.mjs`; `apps/playground/vite.config.ts`; `tests/source-digest.test.ts` | Both builds run inside `buildWithASourceDigest`. A build script names its inputs with static or dynamic imports of relative or `#/` specifiers, and the digest file sits in `dist`. |
| `apps/storybook/every-value.tsx`: `everyValueOf`, `everyBreakpointValueAt`, `keywordGroupsOfAPropertyNotInherited`, `keywordGroupsOfAnInheritedProperty`, `isCssWideKeyword`; `apps/storybook/every-value-judge.ts`: `judgeEveryValue`, `describeBecause`, `generatedPseudoElements`; `apps/storybook/every-breakpoint.ts`: `breakpointsAlikeAt`, `separatingWidths`, `breakpointNames` | The story throws when a prop has fewer than two values. Its play completes no `storybook/test` matcher, so it counts as no play for the behaviour rule. `apps/storybook/tests/every-value-stories.test.ts` reads its `parameters.everyValue` for the breakpoint and keyword checks. |
| `scripts/component-spec.ts`: `openSpecProgram`, `behaviourProps` | Each component's props as the spec reads them, and which of them are behaviour: a callback, a prop that `ControlledProps` or `OpenedProps` declares, an own closed prop of a component that has one of those, and a prop whose declaration is behaviour on any component. |
| `apps/storybook/instrumented-library.ts`: `instrumentedLibrary`; `apps/storybook/story-records.ts`: `instrumented`, `startRecording`, `takeRecord`, `substitutionsOf`, `substitutionTookPlace`; `apps/storybook/story-run.ts`: `storyStarted`, `storyMounted`, `playReturned`, `playOfEveryValueStarted`, `lastStoryRun`; `apps/storybook/story-records.setup.ts`; `apps/storybook/story-records-command.ts`: `recordStory`, `recordedStories`, `setup` | Only in the stories projects, in test mode, `@osechi/core` resolves to a module that wraps each component to record each mount and give each behaviour prop its substitute. A mount counts only when a node it returned is inside the story context's `canvasElement`, and a prop given as `undefined` is not received. Each run again ends at the story's own timeout, which counts as a failure that names the substitution. Storybook's own server and build, and the shipped preview, use the library unwrapped. |
| `apps/storybook/story-controls.d.ts` and `apps/storybook/story-meta.ts` | `ComponentMeta` requires the generated controls as a meta's `argTypes`, and `ComponentStory` has no `argTypes`. |
| `apps/storybook/configurator-story.tsx`: `configuratorOf` | The configurator story renders from the meta's args and changes them through Storybook's channel. |
| `apps/storybook/.storybook/docs-page.ts`: `docsOfEachComponent` | The docs parameters that list no story on a docs page beside its primary one. |
| `packages/core/src/style-props.ts`: `StyleProps` | Each style prop is declared by its row in `style-prop-table.ts` and resolves to the library's source. |
| `apps/storybook/.storybook/preview.ts` and `apps/storybook/.storybook/preview.css` | It loads the library's stylesheet, sets the project's accessibility parameters, whose one axe rule setting is the `color-contrast` rule written from `contrastExceptions`, gives each story its own copy of them, and checks them before each story and after its play function. It captures Solid's diagnostics in one gate it rotates at every hook. |
| `tests/support/contrast-exceptions.ts` | `contrastExceptions` is the one list of colour pairs the owner accepted below their minimum, each with its scheme and the selector of the part that draws it. The broken story `ContrastOutsideTheList` holds that axe still flags a given shade and a pale `c`. |
| `tests/support/browser-gates.ts` | The axe tag list, shared with the primitives' browser harness and the playground's Tabs test. |
| `tests/support/solid-diagnostics.ts` and `tests/support/upstream-diagnostic-exceptions.ts` | The one module the preview's gate captures Solid's diagnostics through, with the upstream exceptions it allows. |
| `apps/storybook/vite.config.ts`, `apps/storybook/stories-project.ts`, `apps/storybook/story-color-scheme.ts`, `apps/storybook/story-color-scheme.setup.ts`, `scripts/browser-instances.ts` and `vite.config.ts` | The root config lists one stories project for each server of `storiesServers`. Each provides its colour scheme, and its setup file sets that scheme on `<html>` before each story and records the page's `color-scheme` after it. The stories projects run in sequence group 2, after the `rules` and `browser` projects. |
| `tests/support/global-setup.ts` | It gives the node tests the test files, run settings and `env` of every project, and the run's test name pattern. |
| `apps/storybook/fixtures` | The broken stories, a Storybook config that takes only them and the real preview, and a test config of their own. |
| `apps/storybook/tests` | The listing, coverage, controls, spec, accessibility-scan, broken-story and interface tests, and their support. |
| `apps/storybook/package.json` | It names `@osechi/core` and `@osechi/configurator` as workspace dependencies, and its scripts are the ones the interface test runs. |
| `.github/workflows/ci.yml` and `tests/ci-verify-jobs.test.ts` | The storybook job's upload step names `staticStorybookDirectory`, comes after the build, and fails when it finds no files. |
| `packages/core/tests/built-library.ts`, `packages/core/tests/component-exports.test.ts` and `scripts/syntax/checker.ts` | The test compares the exports that return a JSX element with the built components and `OsechiProvider` by identity. |
| `tests/rules/workspace-rules.test.ts` and `scripts/repository.ts` | The interface-library rule for `react` and `react-dom`. |
| `pnpm-workspace.yaml`, `scripts/newest-releases.ts`, `scripts/release-sources.ts` and `scripts/check-newest-releases.ts` | The catalog pins Storybook and its addons to stable releases and its Solid framework to one prerelease, on the until-stable channel. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-story-contract --run
```

The first run builds the library and runs the listing, coverage, broken-story, interface and interface-library checks. Run it without `--project`, so the listing holds every project. The second runs every story in each engine and scheme, then the story spec on the records those stories wrote. The story spec fails on a run that leaves out any story, so do not filter the second run.

To look at the stories yourself, run `vp exec storybook dev --ci` in `apps/storybook`. The configuration keeps telemetry off there too.

## The tool and why

Storybook's Vitest addon turns each story into a Vitest browser test, so the stories run in the same runner and engines as every other browser test, and its accessibility addon runs axe after the play function. Storybook's own index and Vitest's own listing decide what runs, so no check repeats a glob. Solid's development build reports its diagnostics through `OBSERVE.diagnostics`, which a capture collects per story. No gate is trusted until the broken story for it fails, and the broken stories run through the same preview, so a gate that stops biting fails a test.

## What a pass covers

- Every story of the index in each installed engine and scheme, under the play, accessibility, settings and diagnostics gates.
- Every public prop of every exported component, with the control its type gives, in each story file's meta, no stale or changed control, and no arg a control adds.
- Every own prop and every shared prop received by a mount, every value of every closed union received, and every behaviour prop, and every value of a closed one, played in Chromium.
- Each broken story in each installed engine, failing for its own reason.
- The static build, which the interface test makes under the collector, and no telemetry from it or from the broken-story runs.
- That the controls and the stories read one library.
- That the values of each `everyValueOf` story look different, or look alike for a reason the story declares and still needs.

## What a pass does not cover

- A value picked in the controls panel. No gate runs on it; the accessibility panel scans it there. A given shade or CSS colour from the `color` select may fall below its contrast, which is the consumer's to check. `packages/core/tests/token-contrast.test.ts` holds the palettes and variants the library chooses.
- The part of a union that its one control cannot give. A text gives no number and no responsive object, a number gives no string, and a select over the `string & {}` idiom offers its literals and no other string. `component` offers every tag Solid's `ValidComponent` takes, because which tag is sensible depends on where the component sits, and it offers no component.
- A default the code does not give as a literal, such as a CSS token or a computed value. It has none in the table.
- A description for every prop. A prop with no doc comment and no style-prop row has a control with no description. No check asks a prop for a doc comment (Q163).
- What a doc comment says. Step 3 of the `open-pull-request` skill has the `comment-sicko` agent judge each comment a branch adds or keeps.
- A control for a function or an object with a method: it is listed with `control: false`.
- The four experimental WCAG 2 A and AA rules: `css-orientation-lock`, `p-as-heading`, `table-fake-caption` and `td-has-header`.
- Telemetry from the stories project inside `vp run verify`. Its Vitest plugin sends its event while Vitest loads the configuration, before any setup can listen.
- A diagnostic raised after the `afterEach` of a file's last story. The gate the preview reopens then is never finished, so no story reports it.
- A pass-through a story throws away. `OsechiProvider`, which returns its children, counts as mounted wherever its children are shown, and its behaviour props still have to play.
- Behaviour in Firefox and WebKit, and in the dark scheme. The substitutions run in Chromium's light stories project only, so a play that tells a value apart only in another engine or in the dark scheme plays nothing.
- A run again that runs out of time. It is not stopped, so its play may still be running beside the runs after it, and a play that passes only after the story's timeout counts as failed and so plays the value.
- A cast to `Defaults`, or an `Object.assign` around what `defaultsOf` returns. Either can make the defaults the controls read disagree with the values `withDefaults` merges at run time, and no check refuses them.
- What a value does, beyond what the play reads of it. A play that only echoes a value back, such as `toHaveAttribute("aria-orientation", "vertical")`, plays it, though it checks no keyboard behaviour.
- Every other value. A value is played when its play tells it from the one substitute its type gives, not from each other literal, and a callback's no-op returns nothing.
- A story that a run leaves changed while the next run as written still passes, and a play that passes or fails by how many times it ran before.
- A default that the library reaches other than through `withDefaults` and a literal fallback on a prop, such as `Math.max(props.columns, 12)`.
- That a story's play function ran to its end. The listing and the plugin's tags hold that a story runs, not a result of the run itself.
- Storybook's interface, which `verify-storybook` drives, and the configurator itself, which `verify-configurator` holds.
- Screenshots and visual changes. No baseline is kept.
- A value that changes only text, the tag, an attribute or a script. `everyValueOf` compares computed style, so the story of such a prop observes something else.
- A breakpoint between the widths the breakpoint stories set, and any other width for the other stories, which run at the test plugin's 1200 by 900 pixels.
- An `openUntil` group, which passes while the values render alike until the follow-up it names lands, and a state the look is not read in, such as hover.
- A library no app consumes, such as `packages/form`: its build writes no digest.
- A package the build reads from the repository root's install, such as `typescript` and `postcss-value-parser`, and `apps/stylex-consumer`, which builds against the library without `builtFromItsSources`.
- The upload itself. Only a pull request's run on GitHub uploads the build.
- Keys that need trusted browser events, such as `Escape` on a modal dialog. The user-event of `storybook/test` dispatches events, so the playground's tests keep those.
- Firefox and WebKit where they are not installed.

## Reading a failure

- **The listing check says the run holds no stories project.** Run it without `--project`.
- **The listing check says a project's `env` holds no tag variable.** Storybook's test plugin renamed or dropped it. Read its tag variables in `@storybook/addon-vitest` again.
- **The listing check names an engine.** The stories project does not run there what Storybook indexes: the root config lost the project, a file holds no story, a story lost the test tag, the plugin was given tags that leave a story out, or the project's config sets its own test name pattern.
- **`vp check` says a meta does not satisfy `ComponentMeta`, or `argTypes` does not exist in `Story`.** Give the meta `argTypes: argTypesOf(Component)` and write no other argTypes.
- **The controls test says the meta gives a prop no control.** Set the meta's `argTypes` to `argTypesOf(Component)` from `virtual:story-controls` with the meta's own component. If it already does, the plugin did not run: read `viteFinal` in `main.ts` and the root config's plugins.
- **The controls test names a prop that is no prop of the component, or a control its type does not give.** Remove the argType the story wrote, or change the prop's type, which is the spec.
- **The controls test says a story is given an arg its file does not write.** An argType carries an action or a default. Remove it, or write the arg in the story.
- **The spec test says no story uses a prop, shows every value of one, or that no play failed with a value substituted.** Add the story it names: an arg or an attribute on the component, `everyValueOf(meta, "prop")` from `#/every-value.tsx`, or a play function that checks what the prop does, so the substitute its type gives fails it.
- **The spec test says a story has no record from Chromium.** The run was filtered to other engines or to the dark scheme, or Chromium is not installed.
- **The spec test says a behaviour prop is not playable.** Its type gives no substitute. Give it a closed union, a callback type, or one that takes `null`.
- **A story fails because it failed as written when it ran again.** Its play or render leaves state, such as a module-level signal or storage, that the next run reads. Reset it in the story's `beforeEach`.
- **A story, the static build or the playground says a `dist` was built from other sources, or holds no digest.** Run `vp run -r build`. A running server takes the new build at the next load. **A build says its sources changed during the build.** Something wrote to them while it ran. Build again.
- **An `everyValueOf` story says two values render alike and no group in force declares them alike.** Give the story the args, or the `within` style, that make each value show. When they render alike by design, add a group whose `because` says why. When by mistake, fix the component, or add an `openUntil` group that names the follow-up.
- **An `everyValueOf` story says a group is no longer needed.** Remove those values from it. For `openUntil`, the follow-up it names has landed. **It names a value it does not show, or a viewport reason without a viewport.** Correct the group.
- **The coverage test names an export.** Add a story file to `apps/storybook/src` whose default export names it, or the static member that holds it, as `component`.
- **A story fails on an axe rule.** The message names the rule and the element. Fix the component or the story. Do not narrow the tags.
- **A story leaves the accessibility gate.** The message names the setting it changed. Remove it, and fix what it hid.
- **A story fails on a Solid diagnostic.** The message names the code. Read it in the `reactivity-diagnostics` skill.
- **A broken story passes, or fails for another reason.** A gate stopped biting, or the reasons crossed. Read the gate in `preview.ts` before anything else.
- **The accessibility-scan test fails.** The addon changed what it leaves out of its scan or which globals skip it. Read its built files again and give `apps/storybook/accessibility-scan.ts` the new lists.
- **The telemetry test lists a request.** `core.disableTelemetry` is gone or a script overrides it.

## When the change is intended

- A new component: add its story file, with `argTypes: argTypesOf(Component)` in a meta that `satisfies ComponentMeta<typeof Component>`. The type checker, the coverage test and the controls test fail until you do.
- A new prop: nothing to edit. Its control comes from its type.
- A new gate: add a broken story for it to the fixtures and its reason to `reasonOf` in `broken-stories.test.ts`. The type of `reasonOf` makes you name one for every broken story.
- A new script in the Storybook package: run it under the collector in the interface test and add it to the scripts that test runs.
- Upgrading Storybook, its addons or its framework: run the check, then read the interface e2e test's output in each engine CI runs.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-story-contract --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
