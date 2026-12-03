---
name: verify-configurator
description: Checks that the prop configurator gives every public prop of every component a control named after it, that its controls are one tab stop each and work by the keyboard in Chromium, Firefox and WebKit, that it passes axe in both schemes, and that the code it prints is the code that renders its preview, for generated values of every component and its scene, compiled and rendered in the browser and on the server. Use when a change edits `apps/configurator`, its scenes, `scripts/configurator-scenes.ts`, how the generator serves the configurator's specs, or Solid, the Solid plugin or fast-check.
---

# Verify the configurator

## The promise

The configurator shows a component's preview, a control for every public prop, and the code that renders the preview, and the three agree.

- Every prop the generator serves with a control has exactly one control in the block, once every group is open, named exactly after the prop, and no two controls share a name. A prop the controls give none has no control.
- A scale's slider says the step it is on, `default` while the prop is unset. The swatches, a `default` and a `custom` radio are one radio group, the chosen one checked; a colour outside them checks `custom` and shows its value.
- Each control is one tab stop, the swatches and a closed union's radios included. By the keyboard alone, Space flips a switch, the arrows move radios and swatches, the arrows, Home and End move a slider, typing fills a field, Enter opens a group and copies exactly the shown code, and each change reaches the preview and the code.
- An arg the page starts with that no public prop declares, such as a text input's `aria-label`, has a control named after it and reaches the preview and the code. Emptying a text field gives the empty string, never an unset a binding reads as a reset. A closed union that can be unset offers `default`. A scale shows its free field only on its `custom` step.
- Each control is described by its prop's type and description, shown as its label's tooltip, with no tab stop of its own; each swatch is one mark, the radio drawn as it.
- Reset is offered while any value differs from the start, and while a custom choice is chosen but not yet typed or a JSON field does not parse even when no committed value differs, and drops them all; Copy says `Copy failed` without a clipboard, and `Copied` gives way to `Copy code` again.
- The preview's scheme switch writes `data-color-scheme` on the preview alone.
- axe finds no violation of WCAG 2 A or AA, colour contrast included, in any component's block, every group open, in either scheme.
- For generated values of every component, the printed code, compiled as a module of its own, renders the markup the preview renders, in Chromium and on the server, and the type checker finds no error in the code each component starts with and none but a refused value in the generated modules. A scene's code is its own module's text, with the printed attributes where it spreads its props and each read of `props.<name>` written as the value the control gives; the generator refuses a scene that writes an attribute a control prints or reads its props other than as `props.<name>`. Editing `defaultValue` remounts the preview so the new initial state shows; editing any other prop keeps the preview's own state.
- The package imports nothing but the library, `solid-js` and `@solidjs/web`, so a page without Storybook mounts it.

## The harm when it breaks

A reader copies code that does not render what they saw, or cannot reach or name a control.

The copied snippet drops a prop, writes text JSX collapses, or orders a style object differently from the preview. A screen reader hears two sliders called `size`, a position instead of a step, or a swatch with no checked state. A keyboard user tabs through fourteen swatches, or cannot reach a prop at all.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `apps/configurator/src/kind-of.ts`: `kindOf`, `inShowingOrder` | The control of a prop is a pure function of its served spec. |
| `apps/configurator/src/element.ts`: `elementOf`, `propsOf` | The preview and the code are made from one element: the props with a control whose value is set and is not the default, in declaration order, and text children outside a scene. |
| `apps/configurator/src/print-element.ts`: `printElement`, `snippetTokens`, `sceneTokens` | The printer returns tokens whose text is the code; a scene's code is its served text around the printed attributes, each read of `props.<name>` written as the value the control gives, and `undefined` when it gives none. |
| `apps/configurator/src/Configurator.tsx`: `Configurator`, `PreviewOf`, `StandaloneConfigurator` | The block renders `PreviewOf` and `snippetTokens` of the same element; the standalone binding keeps the values in a store. The preview remounts when `defaultValue` changes and only then, and Reset is offered while a control reports an uncommitted edit. |
| `apps/configurator/src/controls.tsx`: `ControlOf` | Each control is a native element named after its prop by a label or a legend; the radios of a group share a `name`. A custom choice not yet typed and text that does not parse are reported as pending edits. |
| `apps/configurator/src/code-view.tsx`, `apps/configurator/src/groups.ts`, `apps/configurator/src/scenes.ts`, `apps/configurator/src/spec.ts` and `apps/configurator/src/index.ts` | The code view, the groups of shared props, the scene of each component and the types. |
| `apps/configurator/scenes` | One module per scene, named for the export, whose `Demo` spreads its props once and reads them only as `props.<name>`. |
| `scripts/configurator-scenes.ts`: `sceneTextOf`, `scenesIn`, `sceneFilesIn` | The generator cuts each scene at its spread and refuses one that spreads its props other than once, reads them other than as `props.<name>` or writes a printed attribute. |
| `scripts/syntax/program.ts`: `compileErrorsOf` and `scripts/syntax.ts` | The round-trip check type-checks the printed modules together through `compileErrorsOf`, re-exported by `scripts/syntax.ts`. |
| `scripts/story-controls.ts`: `specsOfEachComponent`, `unprintedPropsOf`, `storyControls` | `virtual:story-controls` serves `specOf`, `sceneOf`, `exportNameOf` and `configuredComponents` from the same read as the argTypes. |
| `scripts/component-props.ts`: `componentsIn` | Each prop carries its literals, what else it takes, whether it is shared (attributing redeclared shared props to their shared owner), its token scale and its colour facts. |
| `apps/configurator/tests` | The checks: the printer and kinds on Node, the block in each engine, the round trip in Chromium and on the server, the scenes and the imports. |
| `vite.config.ts` | It gives the configurator's browser tests a project in every engine with the generator's plugin, and keeps them out of the node project. |
| `tests/support` | The property runner, the build before every run and the Solid diagnostics gate. |
| `solid-js`, `@solidjs/web`, `@solidjs/vite-plugin`, `fast-check`, `axe-core` and `playwright` in the catalog in `pnpm-workspace.yaml` | At the versions the catalog pins. |

Last confirmed against commit `3875cc1`. Run `git diff 3875cc1 -- apps/configurator/src apps/configurator/scenes scripts/configurator-scenes.ts scripts/syntax/program.ts scripts/syntax.ts scripts/story-controls.ts scripts/component-props.ts apps/configurator/tests vite.config.ts tests/support pnpm-workspace.yaml`. If it shows changes to the covered code, read them against the table before you trust a pass. Move the commit forward only after you have confirmed that the table and the checks still describe the code at the new commit.

## Run it

```bash
vp test apps/configurator/tests
```

It runs the Node tests and the browser tests in every installed engine, about two minutes, most of it the block's tests in three engines. With `CI` set, all three engines must be installed.

## The tool and why

No model checker runs on a Solid component, so this is not a proof. The printer's promise is a relation between two renders, so the round trip generates values with fast-check from each component's served specs, compiles the printed code with the repository's own Solid plugin, and compares markup. What a screen reader hears is checked by names axe computes, and the keyboard by Playwright's real key presses in each engine.

## What a pass covers

- Every component the library exports, its scene included, for the controls, names and axe tests, in each installed engine and both schemes.
- 50 generated sets of values per component in the round trip, in Chromium and on the server, every kind of control among them.
- 300 generated elements read back through the TypeScript parser, and 200 checked token by token.
- The keyboard per kind on `Button` and `Tabs`.

## What a pass does not cover

- Values a control cannot give: a responsive object for a scale, a function, an element.
- `script` as a polymorphic `component`, which the round trip leaves out because the browser runs its text.
- The round trip in Firefox and WebKit.
- What the docs page around the block looks like; `verify-storybook` drives Storybook's interface.
- The block bound to Storybook's args; `verify-story-contract` holds that.

## Reading a failure

- **The round trip fails with a counterexample.** It prints the code and both markups. A difference is a printer bug unless the component makes per-instance ids `normalised` does not number; fix the printer in a commit of its own with an example test.
- **A control is missing or doubled for a prop.** Its spec changed kind, or a label lost its `for`; read `kindOf` and the control.
- **Two controls share a name.** A control beside a prop's own lost its suffix.
- **A tab stop test finds focus inside the swatches after Tab.** The radios no longer share a `name`.
- **axe fails.** The message names the component, the rule and the element.
- **A scene is refused.** It spreads its props other than once, or reads them other than as `props.<name>`.

## When the change is intended

- A new component: nothing to edit unless it is a part or compound; then add its scene to `apps/configurator/scenes` and `sceneRenders`.
- A new control kind: add it to `kindOf`, `ControlOf` and the generated values in `apps/configurator/tests/support/values.ts`.
- Printer mutation: copy `apps/configurator/src/print-element.ts`, make `safeText` accept any single-line text, and run `SOLIX_PROPERTY_SEED=1 vp test apps/configurator/tests/round-trip.test.tsx apps/configurator/tests/print-element.test.ts`, which must fail the example test for text JSX would collapse; at that seed the round trip draws no such text, which is why the example test is there. Restore it and confirm with `cmp`. Then sort the keys in `dataTokens` and run the same command, which must fail the round trip on the server with an object whose declarations come out in another order, and the example test for the order of an object's keys.
- Snippet mutation: copy `apps/configurator/src/print-element.ts`, make `snippetTokens` print the element without its last prop, and run `SOLIX_PROPERTY_SEED=1 vp test apps/configurator/tests/round-trip.test.tsx`, which must fail. Restore it and confirm with `cmp`.
- Name mutation: copy `apps/configurator/src/controls.tsx`, give the slider's label the text `size` whatever the prop, and run `vp test apps/configurator/tests/configurator.browser.test.tsx`, which must fail, in every engine, the control-per-prop, shared-name, slider and keyboard tests. Restore it, then make the slider's `aria-valuetext` its position, which must fail the slider test, and then give each swatch radio a `name` of its own, which must fail the swatch, tab-stop and keyboard tests. Restore it and confirm with `cmp`.
- Scene mutation: copy `scripts/configurator-scenes.ts`, make `sceneTextOf` refuse only a scene that never spreads its props, and run `vp test apps/configurator/tests/scenes.test.ts`, which must fail the refusal test. Restore it and confirm with `cmp`.
