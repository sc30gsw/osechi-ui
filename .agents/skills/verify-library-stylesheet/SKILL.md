---
name: verify-library-stylesheet
description: Checks that the library's built stylesheet can always be overridden by a consumer, for every style definition in a generated set and not only the styles the components use today, that it carries the SDK's own rule that keeps a hidden part hidden, and that no rule of the library's styles a page's own `<html>` or `<body>` beyond custom properties and `color-scheme`, while what shows the library's own text takes the font family of `--osechi-font-family`. Use when a change touches the library build pipeline, the cascade layer, the class prefix, the StyleX or UI SDK version, adds `!important` to a library style, or adds a rule that selects an element by its type or selects without a class.
---

# Verify the library stylesheet

## The promise

A consumer's own CSS can always override the library's built stylesheet, which keeps hidden parts hidden and leaves the page's `<html>` and `<body>` alone, their font family included.

The stylesheet starts with `@layer ui-sdk, osechi;`, so every rule of the library beats every declaration of the SDK's that is not `!important`. Inside `ui-sdk` comes the rule the SDK writes at run time to keep a hidden slot hidden, read from the SDK's package and narrowed to an element with a class that starts with the stable class prefix. Every other rule the library build emits sits inside the `osechi` layer, every class starts with the library prefix, and every `!important` declaration sits in `ui-sdk`. No selector's subject names an element type, and a selector that requires no class belongs to a rule that declares only custom properties and `color-scheme` (Q246, Q335). The same holds for each `<style>` a component renders and for the provider's under its default selector. So the page's text keeps the app's font, and what shows the library's own text sets `font-family: var(--osechi-font-family)` in its own class. Every rule the SDK adds at run time sits in `ui-sdk` too.

The titles of the tests in `packages/core/tests/build-output.test.ts` and `packages/core/tests/style-prop-output.test.ts` state the rest: the order of the sub-layers of `osechi`, the hidden layer's one rule, the order of the style-prop and variable rules, the child rules, the `@property` registrations, and that the built style-prop table imports nothing at run time.

## The harm when it breaks

A consumer's rule loses to the library, a hidden part shows, or the library restyles the consumer's page.

Without the order statement, the SDK's layer is declared after `osechi` wherever its styles load after the library's, and a rule of the SDK's beats the library's classes. Without the SDK's rule, a panel that the server renders `hidden` and that a consumer gives a `display` shows until the page hydrates. Without the hidden layer's rule, so does a hidden `Box` that a style prop gives one. A hand copy of the SDK's rule drifts from the one the SDK writes at run time. Without the narrowing, importing the stylesheet hides every hidden element of another library that carries a `data-slot` and that its `style` gives a `display`. A hidden rule that also matches `hidden="until-found"` stops the browser's find in page from revealing such an element. A rule outside the layer, or an `!important` declaration inside it, beats the consumer's own CSS. A class without the prefix can collide with a consumer who also compiles StyleX. A rule on `body`, `html`, `:root` or `*` that sets more than custom properties changes every page that imports the stylesheet. A font rule on the page overrides the font the app chose for its own text, and a component without the token renders its label in the app's font or the browser's control font. A style-prop layer ordered before a StyleX layer lets a component default beat the consumer's style prop, and a breakpoint emitted out of order lets a smaller breakpoint's value win on a wide screen. A shorthand rule emitted after a longhand's lets `p` at md undo `pt={0}`. A custom property that inherits lets `mt="unset"` take an ancestor `Box`'s margin. An import in the table that stays at run time stops `build.mjs` from loading it in plain Node.

## Does your change touch it?

It does if it edits any of these:

| Covered code | What the check assumes about it |
| --- | --- |
| `packages/core/build-pipeline.mjs`: `compileLibrarySource`, `behaviourSdkHiddenRule`, `sdkHiddenRuleSource`, `libraryStylesheet` and the layer and prefix constants it exports, with `LIBRARY_CLASS_PREFIXES` | This is the only code that turns StyleX source into the published stylesheet. `compileLibrarySource` rewrites each `#/` specifier before StyleX runs, since StyleX's resolver refuses one. It takes the layer names, both order statements and the class prefix from the table module, which the library also reads at run time. `behaviourSdkHiddenRule` returns the SDK's rule only when it is one closed `ui-sdk` layer block of one rule that declares only `display: none !important`, and otherwise fails the build. It does not judge the rule's selector, which is the SDK's. |
| `packages/core/build.mjs`, `scripts/dist-specifiers.ts` and `scripts/subpath.ts` | It writes `dist/styles.css` from `libraryStylesheet` and nothing else. |
| `packages/core/src/style-prop-table.ts`: `stylePropRules`, `stylePropClassPrefix`, `breakpointWidths`, `libraryStyleMark`; `packages/core/src/layers.ts`: `childRuleLayer`, `libraryCascadeLayer`, `componentLayer`, `stylePropLayer`, `colorSchemeLayer`, `hiddenLayer`, `behaviourSdkLayer`, `libraryLayers`, `outerLayerOrder`, `libraryLayerOrder`; `packages/core/src/variables.ts`: `defineVariables`, `isVariables` | It imports only `layers.ts` at run time, and `layers.ts` and `variables.ts` import nothing, so plain Node can load it. `libraryLayers` lists the sub-layers of `osechi` in rank order, and the order statements are written from it. |
| `packages/core/src/color-table.ts` and `packages/core/src/color-rules.ts` | The table imports at run time only modules that import nothing. `colorRules` writes the rules of the `colors` layer, which declare custom properties only. No other rule sets the primary's tokens or the slots. |
| `packages/core/src/*.tsx` and `packages/core/src/*.stylex.ts` | Library styles are written with `stylex.create`, `stylex.defineVars` and `stylex.defineConsts`. What shows the library's own text or is a native control the library styles sets `fontFamily` from the `--osechi-font-family` token on its own element or on the element around it. The close button inside the `Modal`'s header and the root of `UnstyledButton` set `fontFamily: "inherit"`, and no other style sets a font family. A component may style `::backdrop` in a nested block, as `Modal.tsx` does. |
| `packages/core/tests/stylesheet-properties.test.ts` | The generated check, on the real `compileLibrarySource` and `libraryStylesheet`. |
| `packages/core/tests/cascade-layers.ts` | It lists the layers nested in a layer in the order the cascade ranks them, and the layers around a declaration. |
| `packages/core/tests/page-rules.ts` and `packages/core/tests/page-rules.test.ts` | `rulesThatStyleThePage` reports a selector whose subject names an element type, alone or in a branch of `:is()` or `:where()`, and a selector that requires no class in a rule that declares anything but custom properties and `color-scheme`. A type selector inside any other pseudo-class, such as `:not()` or `:has()`, is not counted. Both stylesheet tests call it, and so do `packages/core/tests/component-contract.test.tsx` and `packages/core/tests/osechi-provider.test.tsx`. |
| `packages/core/tests/build-output.test.ts`, `packages/core/tests/style-prop-output.test.ts` and `packages/core/tests/built-stylesheet.ts` | They read the built stylesheet and the built style-prop table. Which property a shorthand sets comes from `longhandsSetBy`, written from the CSS specification for horizontal, left-to-right text. |
| `tests/support` | It builds the packages before any test, and holds each test to no Solid development diagnostic. |
| `scripts/syntax.ts` and `scripts/syntax` | `style-prop-output.test.ts` parses the built `dist/style-prop-table.js` with it, to find any import that stays at run time. |
| `packages/core/tests/built-library.ts` | It lists the components that `packages/core/dist` holds, and reads `dist/styles.css` as `builtStylesheet` and each built component as `builtSource(name)`. |
| `packages/core/src/stable-class.ts`: `stableClass`, `stableClassPrefix` | Every stable part class starts with `stableClassPrefix`, and `build-pipeline.mjs` imports it from here to write `LIBRARY_PART_CONDITION`, which the hidden layer's selector and the narrowed SDK rule both take, so both match every part. |
| `apps/playground/tests/behaviour-seam.test.ts` | `behaviour-seam.test.ts` checks in each installed engine that the built stylesheet alone, in a page with no behaviour component, shows a hidden element with a `data-slot` that a style displays and whose class holds the stable class prefix only inside a word, and hides two that a style gives a `display`, one whose class starts with a stable part class and one that has it after a class of the app's. `build-output.test.ts` writes out in full the selector it expects the narrowed SDK rule and the hidden layer's rule to have. It checks, with scripts on and off, that a hidden `Box` that a style prop gives a `display` is not displayed and that one hidden until found keeps the `display` its style prop gives, that no style but the library's own, which carry `data-osechi-rules`, is added before a script runs and every rule in those states no layer and sets only custom properties, that after it every rule added in a `<style>` element without that mark or an adopted style sheet sits in `ui-sdk` and the texts added hold the rule `behaviourSdkHiddenRule` returns, that every `!important` declaration of the page's style sheets sits in `ui-sdk`, read through `apps/playground/tests/support/page-styles.ts`, and that the linked stylesheet names `ui-sdk` before `osechi`. In a hydrated page it checks the same rules again after the clicks and keys of one sequence on the tabs, through `runTimeWrites` in `apps/playground/tests/support/run-time-writes.ts`. |
| `apps/playground/tests/font-family.e2e.ts` and `apps/playground/tests/font-family.test.ts` | In each installed engine, the e2e test reads the scripts-on case and the Vitest test the scripts-off case: the computed `font-family` of `<body>` against what the engine computes for `initial`, the browser's own font, of the boxes inside and outside the provider's theme against `<body>`'s, of a `Button` and a `TextInput` against what it computes for the `--osechi-font-family` token's default, written into a probe, and of the `Button` under the provider's theme against its theme's `fontFamily`. The e2e test also reads the stylesheet-only layer placements, in each of which the app's font wins. |
| `packages/core/tests/font-family.browser.test.tsx`, `packages/core/tests/font-family.ts` and `packages/core/tests/font-family` | In each installed engine, it renders every component under a host with an app's font and reads the computed `font-family` of each root or part its table names, a table merged from the modules of `packages/core/tests/font-family`, one per section of the fixtures, and a root case named once, and typed as a mapped type over the library's exports, so the type checker refuses it until a new component has an entry and a test fails when a component of the fixtures is in no module its glob collects: the token's default for what shows the library's own text or is a native control the library styles, and the app's font for what holds the app's content and, as the one exception among native controls, for `UnstyledButton`. It also gives the roots of `TextInput`, `Tabs`, `Accordion`, `Button.Group` and `Modal` `ff` and `--osechi-font-family`, and reads that the token reaches their text parts and `ff` does not. |
| `scripts/browser-engines.mjs` | It lists the engines the browser tests run on. |
| `vite.config.ts` | It sets the test include globs, the global setup and the node project's setup files. |
| `@stylexjs/babel-plugin`, `@stylexjs/stylex`, `@ui-sdk/core`, `@babel/core`, `@babel/plugin-syntax-jsx`, `@babel/preset-typescript`, `postcss` and `postcss-selector-parser` in the catalog in `pnpm-workspace.yaml` | Each at the version the catalog pins. The module and function that `sdkHiddenRuleSource` names hold for that version of the SDK. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-library-stylesheet --run
```

The Vitest run takes about ten seconds with one engine installed. The e2e run reads the scripts-on and stylesheet-only cases in the built playground.

## The tool and why

No verifier runs on a JavaScript build script, so this is not a proof. `stylesheet-properties.test.ts` uses fast-check to generate style definitions and runs each through the real `compileLibrarySource` and `libraryStylesheet`, then parses the result with PostCSS. Nothing is modelled by hand.

## What a pass covers

- The generated definitions of `stylesheet-properties.test.ts`: style namespaces over its CSS properties and two private custom properties, sometimes a `::backdrop` block, with values that are plain or conditional on pseudo-classes, `data-*` attributes, the `open` attribute, `@media`, `@supports` and `stylex.when`, nested as deep as the generator allows. For each, the stylesheet keeps the layer order, the SDK's rule, the prefix and the page rule.
- The stylesheet that the real library sources build to, the SDK's rule the build reads and the malformed ones it refuses.
- What the page does in each installed engine with the built stylesheet, scripts on and off.
- The computed `font-family` of every component's parts in each installed engine.

## What a pass does not cover

- `stylex.keyframes`, `stylex.createTheme`, pseudo-elements other than `::backdrop`, conditions inside a `::backdrop` block, and styles whose values are only known at run time. The container rules a component renders at run time are not in the stylesheet. `packages/core/tests/component-contract.test.tsx` checks that they state no layer, and their registrations and their classes.
- The browser's cascade itself. That an unlayered rule beats a layered one comes from the CSS specification. `apps/playground/tests/button.e2e.ts`, `apps/playground/tests/button.test.ts`, `apps/playground/tests/box.e2e.ts` and `apps/playground/tests/box.test.ts` check it in each installed engine for a few cases.
- A consumer who puts their own CSS in a layer declared before `osechi`. That consumer loses to the library.
- A consumer who names `osechi` in a layer order of its own before the library's stylesheet, or imports the stylesheet into a layer. That consumer decides where `ui-sdk` falls, and `packages/core/README.md` says to name it before `osechi`.
- A hidden part with no slot whose consumer class or `style` sets `display`, such as a `Box`. The hidden layer's rule loses to it, as every rule of the library does. A part with a slot is hidden by the SDK's rule instead.
- A selector the consumer gives the provider as `cssVariablesSelector`. The provider writes its theme's tokens under it, `body` included.
- The rules the SDK adds at run time, in `ui-sdk`. They are the SDK's, and its hidden rule requires no class.
- A type selector inside a pseudo-class other than `:is()` and `:where()`, and what a page's `<html>` or `<body>` takes once the app gives it, or `<head>`, a class.
- What the browser paints for the `color-scheme` that `data-osechi-color-scheme` sets on `<html>`. `packages/core/README.md` says what an app that paints no `<body>` gets.
- A part the table in `packages/core/tests/font-family.browser.test.tsx` leaves out. The type checker requires an entry for every export that takes `classes` and `styles`, but each entry reads only the parts it names, and `AccordionChevron` and `TabsIndicator`, which show no text, read none.
- Which font the engine renders. The check compares the computed font-family list, not the face the engine picked from it.
- `!important` in generated definitions. The generator never writes it, so only the real sources are checked for it.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/consumer-styling.md` and `.agents/skills/verify-playground/features/layout.md`.

## Reading a failure

- **An `expect` fails.** This is a real break. fast-check prints the smallest definition that triggers it under `Counterexample`, with a `seed` and `path`. Report which definition, and which rule left the layer or lost the prefix. Do not loosen the assertion.
- **The page rule names a selector.** It says whether the selector's subject names an element type or the selector requires no class beside a declaration it names. Give the rule a class of the library's, or move the declaration to the element that carries one.
- **The font test names `body`, `button`, `textInput` or a component.** `body` computing the token means a rule of the library sets the page's font again. A `button`, a `textInput` or a component of `font-family.browser.test.tsx` computing the app's font, or the engine's own, such as `"Times New Roman"` in Chromium, `serif` in Firefox or `-webkit-standard` in WebKit, or its control font, means its style lost `fontFamily` from the `--osechi-font-family` token. One that holds the app's content computing the token means its style took the token.
- **`BABEL_TRANSFORM_ERROR` from StyleX.** The generator wrote source that StyleX rejects, so the check never ran for that input. Fix the generator in `stylesheet-properties.test.ts`, as `withoutRepeatedConditions` does for a condition nested inside itself.
- To replay one failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.

## When the change is intended

- Renaming a layer or the prefix: change the constant in `packages/core/src/style-prop-table.ts`. The build and the tests import it, so they follow.
- Adding a second top-level layer, or emitting rules outside the layer on purpose: this changes the contract in `AGENTS.md`. Change that rule first, then the assertion on the stylesheet's top-level nodes.
- Styling `<body>`, `<html>`, `:root` or every element on purpose, with more than custom properties and `color-scheme`, its font family included: the owner decided the library paints no page (Q246) and sets no page font (Q335). This changes the contract in `AGENTS.md`. Change that rule first.
- Changing a breakpoint: the owner fixed them. Change the table in `packages/core/src/style-prop-table.ts` and `ownerBreakpoints` in `built-stylesheet.ts` together. `apps/playground/tests/support/box-cascade.ts` and `apps/playground/tests/layout.test.ts` read the widths from the table.
- A new shorthand style prop: give each of its longhand rows `within` naming it. If its CSS property is not one `longhandsSetBy` knows, add the longhands it sets there, from the CSS specification.
- Upgrading StyleX: change the version in the catalog in `pnpm-workspace.yaml`, then run the check.
- Upgrading the SDK: if the build fails in `behaviourSdkHiddenRule`, find where the new version writes its hidden rule, point `sdkHiddenRuleSource` at it, and run the check. `behaviour-seam.test.ts` fails if the rule the SDK writes at run time differs from the one the build read.
- Using a StyleX feature listed under "does not cover": add it to the generator first.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-library-stylesheet --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
