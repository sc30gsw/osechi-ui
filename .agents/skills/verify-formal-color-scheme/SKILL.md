---
name: verify-formal-color-scheme
description: Model-checks with tla-ts, on one model in TLA+ and one in TypeScript, a colour-scheme provider that reads its manager then writes the computed scheme, refuses its controls under force, and a nested provider that owns a scheme only with getRootElement, and replays every step of the TLA+ model's state graph against the kernel in packages/core/src/color-scheme-states.ts that createProvidedColorScheme, resolvedColorScheme and OsechiProvider call and every step of both against the rendered provider. Use when a change edits packages/core/src/color-scheme.ts, packages/core/src/color-scheme-states.ts, packages/core/src/color-schemes.ts, packages/core/src/osechi-provider.tsx, formal/color-scheme, tests/formal-differential.test.ts, tests/support/formal-successors.ts or packages/core/tests/color-scheme-model.browser.test.tsx.
---

# Verify formal colour scheme

## The promise

A provider writes nothing of the scheme until it has read its manager. After that it writes the forced scheme, else the stored one, else the default, with `auto` resolved by the system. Under `forceColorScheme` its controls change nothing. A provider inside another owns a scheme only with `getRootElement`; without it, it passes the outer scheme on, and throws when it is given scheme props.

`formal/color-scheme/ColorScheme.tla` is the hand-written TLA+ specification of one provider. `NestedScheme.tla.ts` is the nested decision, and its step calls the kernel. tla-ts checks every rule of both. `ColorScheme.tla` restates the kernel in `packages/core/src/color-scheme-states.ts`, which `createProvidedColorScheme`, `resolvedColorScheme` and `OsechiProvider` call. `tests/formal-differential.test.ts` ties those two: from every state the model reaches, the step the kernel gives is the one the model takes. `packages/core/tests/color-scheme-model.browser.test.tsx` ties the models to the component: it renders the built `OsechiProvider` over local storage and an emulated system scheme, takes every step from each state that has read the manager, and compares the attribute, the held and computed scheme and the stored one with the model. It reads the graphs through `stateGraphOf` in `tests/support/state-graph-command.ts`, which runs tla-ts in Node.

## Covered code

| Covered code | What this skill checks |
| --- | --- |
| `packages/core/src/color-scheme-states.ts`: `heldColorScheme`, `writtenColorScheme`, `schemeChangeAccepted`, `nestedScheme` | The kernel the provider, `resolvedColorScheme` and `OsechiProvider` call for the held scheme, the written scheme, whether the controls change it, and the nested decision. |
| `packages/core/src/color-scheme.ts`: `createProvidedColorScheme`, `packages/core/src/color-schemes.ts`: `resolvedColorScheme`, `packages/core/src/osechi-provider.tsx`: `OsechiProvider` | The provider takes the held and written scheme and whether a change is accepted from the kernel. `resolvedColorScheme` takes the written scheme from the kernel. `OsechiProvider` takes the nested decision from the kernel. The rendered replay runs `createProvidedColorScheme` and `OsechiProvider`. No check of this skill runs `resolvedColorScheme`: `tests/formal-kernels.test.ts` holds only that a library source imports the kernel. |
| `formal/color-scheme` | The models `ColorScheme.tla`, with its `.cfg`, and `NestedScheme.tla.ts`, with their chart setups and views. |
| `tests/formal-differential.test.ts`, `tests/support/formal-successors.ts` | The replay of ColorScheme: its state graph against the kernel's steps, over 144 states. |
| `tests/formal-typescript-models.test.ts` | The check that NestedScheme reaches the starts, the states and the steps its `.chart.ts` gives. |
| `packages/core/tests/color-scheme-model.browser.test.tsx`, `packages/primitives/tests/support/model-graph.ts`, `tests/support/state-graph-command.ts`, `packages/core/spec/commands.ts`: `specCommands` | The rendered replay: every step from the 72 states of ColorScheme that have read the manager, each control again under every force, and the 8 setups of NestedScheme. |

## Run it

```sh
node scripts/run-skill-checks.ts verify-formal-color-scheme
```

When the kernel or the nested model changes, run `node scripts/check-model-guards.ts formal/color-scheme/NestedScheme.tla.ts` too. It breaks the kernel in each small way it can, one at a time, and names every break that changes a step while each rule still holds. Add the rule that each one breaks.

## What holds

- Nothing is written before the manager is read.
- A provider that has read writes the computed scheme.
- A forced scheme refuses the controls.
- A nested provider with a root, or with no outer provider, owns the scheme.
- Scheme props without a root throw.
- A nested provider with no scheme props passes the outer scheme on.

## Assumptions

- tla-ts, as the catalog in `pnpm-workspace.yaml` pins it and `scripts/formal/tlc.ts` runs it.
- Contrast, the built stylesheet, the pre-paint script and the playground stay with `verify-color-scheme`.
- The transition stop while a scheme changes stays with `verify-formal-transition-stop`.

## What this does not check

- That a rendered provider writes nothing before it has read its manager. The rendered replay starts after the read.
- Token contrast, `light-dark()`, and the cascade, which `verify-color-scheme` checks.
- The manager in local storage telling another page, which the colour-scheme browser tests check.
