---
name: verify-run-time-styles
description: Checks that every `<style>` the library or UI SDK adds to a page at run time carries the Content Security Policy nonce that `OsechiProvider` is given, in the server's markup and after hydration in Chromium, Firefox and WebKit, and that the theme `createTheme` types reaches the `--osechi-*` tokens from outside every cascade layer, for generated themes, selectors and nonces and not only the theme the playground uses. Use when a change edits `OsechiProvider`, `createTheme`, `LibraryStyle`, how the seam gives the SDK its nonce, adds a run-time `<style>`, or changes the SDK's version, Solid, the Solid plugin or Playwright.
---

# Verify the run-time styles

## The promise

Every `<style>` that the library or the SDK adds at run time carries the page's nonce, and the theme reaches the library's tokens.

`OsechiProvider` takes `theme`, `getStyleNonce`, `cssVariablesSelector`, `withCssVariables` and `cssVariablesResolver`, and the colour-scheme props that `verify-color-scheme` covers. While the colour scheme it owns changes, it also renders the transition-stop rule with `LibraryStyle`. It writes one `<style>` for its theme, outside every cascade layer and at no specificity. One rule under `:where()` of `cssVariablesSelector`, `:root` by default, sets each `--osechi-*` token the theme's keys and sizes name, then the font tokens of `fontFamily`, `fontFamilyMonospace` and `headings.fontFamily`, then `--osechi-radius-default` for a `defaultRadius` that is a `radius` key, a finite number of pixels as rem or any other length, and no `font-family` of its own. Each component that shows the library's own text reads `--osechi-font-family` itself, so a theme's `fontFamily` reaches those components and not the text beside them. For a `primaryColor` that names a palette, `@scope (<selector>)` holds one rule at no specificity, `:where(:scope,[data-osechi-color-scheme])`, that points every shade of the primary at that palette, so the nearest provider's primary wins on a scope that is itself a scheme island, on an island inside it, and under an outer selector with an id. The same scope rule holds `--osechi-color-white` and `--osechi-color-black` for a theme's `white` and `black`, and, for each palette of the provider's own `colors` that `themePalettesOf` keeps, its ten shade tokens and its `contrast`. A palette whose name the library has no class for also gets that class, in `@scope` rules after the `primaryShade` rules. The rule writes again the primary's pointers when the merged primary points at one of those palettes, each virtual colour over one of them, and every palette of the merged `colors` when the theme gives `white`, `black`, `luminanceThreshold` or `primaryShade`, with the `contrast` token of every library palette and the primary's pointers when the merged theme also has a `primaryShade`. No rule of the theme sets a part's text: each palette's class reads the palette's `contrast` token. `themeStyleSheet` warns once in development of each entry of the provider's own `colors` that `themePalettesOf` leaves out. `themePalettesOf` refuses a name that is `primary`, no identifier, a CSS colour keyword of no library palette or one whose palette class the library uses, and shades that name the palette's own tokens. A finite `luminanceThreshold` writes `--osechi-luminance-threshold` last in the `:where()` rule, after the `defaultGradient` tokens. A value or selector that is empty or blank, holds `;`, `{`, `}`, `<`, `!`, `\` or `/*`, or leaves a bracket or a quote open, a `null`, and a key or size that names no token write nothing. A provider given no `getStyleNonce`, or one that gives `undefined`, `null` or an empty or blank string, takes the nonce of the provider around it. It writes no style when nothing is left or `withCssVariables` is `false`. The theme sits outside every cascade layer (Q349), so it beats the library's defaults wherever the page links the stylesheet. Its rules have no specificity, so a consumer's own token override outside any layer still beats it.

Every `<style>` the library adds at run time is rendered by `LibraryStyle`, which takes the nonce from the provider and marks the element with `data-osechi-rules`. UI SDK reads its nonce only from a `<meta property="csp-nonce">` in the head, once per document, at its first style; `createBehaviour` writes that meta with the provider's nonce before the SDK can write, when the head holds none. So on a page whose policy refuses a style without the nonce, the server's markup and every engine after hydration show every `<style>` with the page's nonce, the theme's and the SDK's alike, so the policy accepts each.

## The harm when it breaks

Under a strict Content Security Policy the page loses its theme or the SDK's rules.

Under a policy that names a nonce in `style-src`, a `<style>` without it is dropped. A theme style without the nonce leaves the page in the default theme. The SDK's style without it loses the rule that keeps a hidden slot hidden after hydration, so a panel the user did not select shows when a consumer gives it a `display`. A theme value that holds `;` or `}` would end its declaration or its rule and write CSS of its own, and one that holds `<` could close the `<style>` element. A theme inside a layer would lose to the library's defaults on a page that links the stylesheet after the markup with the Tailwind entry, or imports it into a layer of its own.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/osechi-provider.tsx`: `OsechiProvider` | It provides what `nonceOf` makes of what `getStyleNonce` gives, or else the nonce of the provider around it, through `PageNonceContext` to everything inside it, and renders the theme's style sheet with `LibraryStyle` before its children when `themeStyleSheet` gives one and `withCssVariables` is not `false`. |
| `packages/core/src/create-theme.ts`: `createTheme`, `OsechiTheme`, `scaleOfThemeKey`, `themeFonts`, `themeStyleSheet`; `packages/core/src/theme-palettes.ts`: `themePalettesOf` | `OsechiTheme` takes each scale key's sizes and each font path as a string. `defaultRadius` writes `--osechi-radius-default`. `themeStyleSheet` writes outside every cascade layer and writes nothing that `isWritable` refuses. A written `fontFamily` writes only the token. `white`, `black`, `luminanceThreshold` and `colors` write the tokens they name. `themePalettesOf` parses a `colors` record on each read and warns of nothing. `createTheme` gives back what it is given. |
| `packages/core/src/library-style.tsx`: `LibraryStyle` | The one writer of a run-time `<style>` in the library, for the provider's theme, its transition-stop rule while the scheme changes, and the container queries of each `Grid` and `SimpleGrid`: the nonce from `PageNonceContext`, `data-osechi-rules` set to what it styles. |
| `packages/core/src/Grid.tsx`, `packages/core/src/GridCol.tsx` and `packages/core/src/SimpleGrid.tsx` | `Grid` and `SimpleGrid` each render their container-query rules, when they have any, as a `LibraryStyle` in a `Show` before the root or the `container` part, so they carry the provider's nonce. `Grid`'s rules also hold the responsive variables of its columns, and `GridCol` renders none. |
| `packages/core/src/run-time-style.ts`: `PageNonceContext`, `nonceOf` | The context defaults to no nonce, so a component outside a provider still renders. The mark, `libraryStyleMark`, is in `packages/core/src/style-prop-table.ts`, which imports at run time only `packages/core/src/layers.ts`, where the layer order is and which imports nothing. `nonceOf` gives `undefined` for a nonce that is not a string, or is empty or blank, and `OsechiProvider` and `ColorSchemeScript` read their own nonce through it before they take the page's. |
| `packages/core/src/headless.ts`: `createBehaviour` | It reads the provider's nonce once, untracked, and appends the `csp-nonce` meta to the head only in the browser, only for a nonce `nonceOf` kept, and only when the head holds no such meta, setting the nonce through the element's `nonce` property, so the attribute never shows it. |
| `packages/core/tests/osechi-provider.test.tsx` | It renders the built provider on the server for generated themes, selectors, nonces and `withCssVariables`, parses the style with PostCSS, and compares the declarations with a model built from `scaleOfThemeKey`, `themeFonts` and the tokens in `packages/core/src/tokens.stylex.ts`, and renders a provider inside another for generated nested themes. |
| `tests/rules/library-modules.test.ts` | It refuses a `<style>`, a created style element, or a constructed or adopted style sheet in any library source but `library-style.tsx`. It finds those DOM members by their declarations in `lib.dom`, a destructured member included. A call through `call`, `apply` or another function is not followed. |
| `packages/core/src/css-syntax.ts`: `declarable` | It refuses an empty or blank theme value or selector, and one that ends a declaration, before the theme writer's own checks. |
| `packages/core/src/style-prop-table.ts`: `libraryStyleMark`; `packages/core/src/tokens.stylex.ts`: `tokens` | The mark every library `<style>` carries, and the tokens the theme check's model reads. |
| `apps/playground/src/middleware.ts`, `apps/playground/src/style-nonce.ts`, `apps/playground/src/App.tsx` and `apps/playground/src/section-order.ts` | Each request gets a nonce of its own and a policy of `style-src 'self' 'nonce-…'; style-src-attr 'unsafe-inline'`. The app gives the provider that nonce on the server and in the browser, so it still has it when the head lost the meta. |
| `apps/playground/src/sections/theme-setups.ts` and `apps/playground/src/sections/ThemeSection.tsx` | The theme's spacing and font family, the attribute its selector names, the two boxes, one under it and one outside it, and the `Button` under it. |
| `apps/playground/tests/font-family.e2e.ts` and `apps/playground/tests/font-family.test.ts` | In every engine, scripts on and off: the `Button` under the theme's selector computes the theme's `fontFamily`, a `Button` outside it the token's default, and the boxes the page's font. |
| `apps/playground/tests/style-nonce.test.ts` | Two responses have different nonces, and every `<style>` of the server's markup carries its page's nonce. With scripts off, in every engine, every `<style>` carries the nonce, the SDK's hidden rule is absent, and the boxes take the theme's spacing or the library's. |
| `apps/playground/tests/style-nonce.e2e.ts` | In every engine, a hydrated page and a hydrated page whose head lost every nonce meta: every `<style>` carries the page's nonce, the SDK's hidden rule is there, exactly one library style holds the theme, and the boxes take the spacing and padding as above. |
| `e2e.config.ts` and `apps/playground/tests/support/e2e-playground.ts`: `test` | `e2e.config.ts` serves the production build of the playground, `dist/server/node.js`, once for each installed engine. `test` opens the page and waits for hydration before each e2e test, and after it fails the test on any console error, warning or page error that the page recorded. |
| `scripts/expected-values.ts` | The token sentinels it writes into a page carry the page's nonce, so the policy lets every other playground test read them. |
| `@ui-sdk/core` in the catalog in `pnpm-workspace.yaml` | At the version the catalog pins, `writeStyle` in `dist/foundation/platform/style.js` takes its nonce from `meta[property="csp-nonce"]`, caches it per document at the first write, and appends a `<style>` with that nonce. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-run-time-styles --run
```

Each run builds the library and the app before any test. With `CI` set, all three engines must be installed.

## The tool and why

No verifier runs on a Solid component or on a browser's policy, so this is not a proof. What the provider writes is a function of its props, so the first test generates them with fast-check and checks the real built provider against a model. Whether a browser accepts each style is a fact of each engine, so the browser tests serve the real page under a real policy and check that every style the engine holds carries the policy's nonce.

## What a pass covers

- `generatedRuns` draws per run, as `osechi-provider.test.tsx` sets it: every scale key and two that are not, each font key, a `defaultRadius` of several shapes, sizes the tokens have and three that are not, plain values and values `isWritable` refuses, `null` and `undefined`, a `luminanceThreshold` of several shapes, valid and refused selectors, a nonce or none, and `withCssVariables` on, off or left out. Two more properties draw `white` and `black`, and a `colors` palette of 8 to 12 values under a valid name, a library palette's, `primary`, a CSS colour keyword, no identifier, or `shade`, `custom` or `white-text`. A fourth draws nested providers with outer palettes `brand` or `teal` and inner palettes `ocean`, `teal`, `blue`, `brand`, `shade` or `white-text`, with or without a virtual colour, `black`, `luminanceThreshold` or `primaryShade`. For an inner palette it keeps, the inner provider writes a library palette's `contrast` exactly when the merged theme has a `primaryShade` and it gives a key the text reads, and the primary's pointers in that case or when it replaces the palette the primary points at, never a library palette's shades. Every `--osechic-shade-contrast` it writes reads a palette's `contrast` token. One more renders a spread virtual colour and one whose shades mix its own tokens.
- Two responses with different nonces, and in each installed engine the playground's page with scripts off, hydrated, and hydrated without the meta: the nonce of every `<style>` each holds, the theme's among them and, once hydrated, the SDK's.

## What a pass does not cover

- A theme that changes after the first render. The provider's style follows it, and the browser keeps applying an element whose nonce it accepted once, but no test changes the theme.
- A page that renders a behaviour component outside every `OsechiProvider` before the first one inside it. The SDK caches the page's nonce at its first style, so a later meta comes too late.
- An adopted style sheet the SDK constructs, which it does only where the meta carries an empty nonce; no policy restricts one.
- Nested providers' palettes in a browser, and the development warning `themeStyleSheet` gives for a palette it leaves out, which `packages/core/tests/colour-theme.browser.test.tsx` checks in Chromium, Firefox and WebKit outside this skill's run.
- That the playground's page holds the container-query styles of `Grid` and `SimpleGrid`. The browser tests check the nonce of every style the page holds, and none requires those.
- The transition-stop rule, whose nonce `packages/core/tests/transition-stop.browser.test.tsx` checks outside this skill's run, and the custom properties `cssVariablesResolver` adds to the theme's style, which no test of this run gives.
- The nonce of nested providers in a browser. The server test renders an inner provider with no `getStyleNonce` inside one that has it. Their primary, which `apps/playground/tests/button.e2e.ts` holds in the browser, is not a nonce matter.
- A theme style first created in the browser, after a theme or `withCssVariables` changes or on a client-side navigation. It takes what `getStyleNonce` gives in the browser, so a getter that reads only the request gives none there.
- A `<style>` written through `dynamic`, `<Dynamic>`, `innerHTML` or `insertRule`. The convention test finds only a JSX `<style>`, a created element and a style sheet, and no library source does these.
- A refusal the engine reports. No test of this run listens for one; each reads the nonce of every style and proves the theme by its computed value.
- Firefox and WebKit where they are not installed.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/theme-and-nonce.md`.

## Reading a failure

- **The server test fails on a nonce.** A `<style>` in the markup does not carry the page's nonce: a run-time style was rendered without `LibraryStyle`, or `LibraryStyle` lost the provider's nonce.
- **The browser test fails on the nonces with an empty one at the end.** A style the SDK added carries no nonce. With the meta removed, `createBehaviour` no longer writes it, or the SDK reads its nonce from somewhere else now; read `writeStyle` in the pinned SDK.
- **The theme value differs.** The theme's style was dropped, or its selector or layer changed.
- **The generated test fails.** fast-check prints the theme, selector and nonce under `Counterexample`. Say which rule broke in the terms of the test's title.
- To replay one failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.

## When the change is intended

- A new theme key for a scale: add it to `scaleOfThemeKey` with the scale whose tokens it sets. The type and the generated test follow.
- A new theme key for one token, as the font keys are: add a row to `themeFonts`, with its path, its token and how it is read from the theme, and add it to the generator in `osechi-provider.test.tsx`, whose model reads `themeFonts`.
- A new run-time style in the library: render it with `LibraryStyle`, and add what it styles to the playground so the browser test sees it. Read it there through `inSection(browser, id)` from `apps/playground/tests/support/in-section.ts`. `tests/rules/playground-locator-ratchet.test.ts` fails an e2e file whose page-wide reads rise above its baseline in `tests/rules/fixtures/playground-locator-ratchet.ts`.
- Upgrading the SDK: read how `writeStyle` finds its nonce in the new version, and change `createBehaviour` with it before you rerun.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-run-time-styles --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
