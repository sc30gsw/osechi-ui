---
name: verify-run-time-styles
description: Checks that every `<style>` the library or UI SDK adds to a page at run time carries the Content Security Policy nonce that `OsechiProvider` is given, in the server's markup and after hydration in Chromium, Firefox and WebKit, and that the theme `createTheme` types reaches the `--osechi-*` tokens from outside every cascade layer, for generated themes, selectors and nonces and not only the theme the playground uses. Use when a change edits `OsechiProvider`, `createTheme`, `LibraryStyle`, how the seam gives the SDK its nonce, adds a run-time `<style>`, or changes the SDK's version, Solid, the Solid plugin or Playwright.
---

# Verify the run-time styles

## The promise

Every `<style>` that the library or the SDK adds at run time carries the page's nonce, and the theme reaches the library's tokens.

`OsechiProvider` writes one `<style>` for its theme, outside every cascade layer and at no specificity, under `:where()` of `cssVariablesSelector`, `:root` by default. It sets the `--osechi-*` tokens its theme names and no `font-family` of its own, since each component that shows the library's own text reads `--osechi-font-family` itself. The titles of the tests in `packages/core/tests/osechi-provider.test.tsx` state what each theme key writes. No rule of the theme sets a part's text: a palette's `contrast` token is the one place a `primaryShade` changes the text. A value or selector that could end its declaration or its rule, close the `<style>`, mark itself `!important` or swallow the declarations after it writes nothing. A provider given no usable nonce takes the nonce of the provider around it. The theme sits outside every cascade layer (Q349), so it beats the library's defaults wherever the page links the stylesheet and whatever layer order the app states. Its rules have no specificity, so a consumer's own token override outside any layer still beats it.

Every `<style>` the library adds at run time is rendered by `LibraryStyle`, which takes the nonce from the provider and marks the element with `data-osechi-rules`. UI SDK reads its nonce only from a `<meta property="csp-nonce">` in the head, once per document, at its first style. `createBehaviour` writes that meta with the provider's nonce before the SDK can write, when the head holds none. So on a page whose policy refuses a style without the nonce, the server's markup and every engine after hydration show every `<style>` with the page's nonce, and the policy refuses none.

## The harm when it breaks

Under a strict Content Security Policy the page loses its theme or the SDK's rules.

Under a policy that names a nonce in `style-src`, a `<style>` without it is dropped. A theme style without the nonce leaves the page in the default theme. The SDK's style without it loses the rule that keeps a hidden slot hidden after hydration, so a panel the user did not select shows when a consumer gives it a `display`. A theme value that holds `;` or `}` would end its declaration or its rule and write CSS of its own, and one that holds `<` could close the `<style>` element. A theme inside a layer would lose to the library's defaults on a page that links the stylesheet after the markup with the Tailwind entry, or imports it into a layer of its own.

## Does your change touch it?

| Covered code | What the checks assume about it |
| --- | --- |
| `packages/core/src/osechi-provider.tsx`: `OsechiProvider` | It provides its nonce, or else the nonce of the provider around it, through `PageNonceContext`, and renders the theme's style sheet with `LibraryStyle` before its children. |
| `packages/core/src/create-theme.ts`: `createTheme`, `OsechiTheme`, `scaleOfThemeKey`, `themeFonts`, `themeStyleSheet`; `packages/core/src/theme-palettes.ts`: `themePalettesOf` | `OsechiTheme` takes, for each key of `scaleOfThemeKey`, the sizes the tokens of that scale have, and a string for each path of `themeFonts`. `themeStyleSheet` writes its rules outside every cascade layer, and nothing for a selector or a value that `isWritable` refuses or a palette `themePalettesOf` leaves out. `themePalettesOf` keeps no cache, and `mergeThemes` merges `colors` as any other record. |
| `packages/core/src/library-style.tsx`: `LibraryStyle` | The one writer of a run-time `<style>` in the library. |
| `packages/core/src/Grid.tsx`, `packages/core/src/GridCol.tsx` and `packages/core/src/SimpleGrid.tsx` | Each renders its container-query rules as a `LibraryStyle`, so they carry the provider's nonce. The playground's `Grid` and `Simple grid` sections render them on the page the browser test opens. |
| `packages/core/src/run-time-style.ts`: `PageNonceContext`, `nonceOf` | The context defaults to no nonce, so a component outside a provider still renders. `nonceOf` gives `undefined` for a nonce that is not a string, or is empty or blank. |
| `packages/core/src/headless.ts`: `createBehaviour` | It reads the provider's nonce once, untracked, and appends the `csp-nonce` meta only in the browser and only when the head holds none, through the element's `nonce` property, so the attribute never shows it. |
| `packages/core/tests/osechi-provider.test.tsx` | It compares the provider's style with a model built from `scaleOfThemeKey`, `themeFonts` and the tokens. |
| `tests/rules/library-modules.test.ts` | It refuses a run-time `<style>` in any library source but `library-style.tsx`. A call through `call`, `apply` or another function is not followed. |
| `packages/core/src/css-syntax.ts`: `declarable` | It refuses an empty or blank theme value or selector, and one that ends a declaration, before the theme writer's own checks. |
| `packages/core/src/style-prop-table.ts`: `libraryStyleMark`; `packages/core/src/tokens.stylex.ts`: `tokens` | The mark every library `<style>` carries, and the tokens the theme check's model reads. |
| `apps/playground/src/middleware.ts`, `apps/playground/src/style-nonce.ts` and `apps/playground/src/App.tsx` | Each request gets a nonce of its own and a policy of `style-src 'self' 'nonce-…'; style-src-attr 'unsafe-inline'`. The app gives the provider that nonce on the server and in the browser, so it still has it when the head lost the meta. |
| `apps/playground/src/sections/theme-setups.ts` and `apps/playground/src/sections/ThemeSection.tsx` | The theme's spacing and font family, the attribute its selector names, the two boxes, one under it and one outside it, and the `Button` under it. |
| `apps/playground/tests/font-family.e2e.ts` and `apps/playground/tests/font-family.test.ts` | The e2e test checks the scripts-on case and the Vitest test the scripts-off case. |
| `apps/playground/tests/style-nonce.test.ts` | It reads the nonce from the policy header and listens for `securitypolicyviolation`. |
| `scripts/expected-values.ts` | The token sentinels it writes into a page carry the page's nonce, so the policy lets every other playground test read them. |
| `@ui-sdk/core` in the catalog in `pnpm-workspace.yaml` | At the version the catalog pins, `writeStyle` in `dist/foundation/platform/style.js` takes its nonce from `meta[property="csp-nonce"]`, caches it per document at the first write, and appends a `<style>` with that nonce. |

## Run it

```bash
node scripts/run-skill-checks.ts verify-run-time-styles --run
```

It takes about fifteen seconds with one engine installed, most of it the build that every test run starts with.

## The tool and why

No verifier runs on a Solid component or on a browser's policy, so this is not a proof. What the provider writes is a function of its props, so the first test generates them with fast-check and checks the real built provider against a model. Whether a browser accepts each style is a fact of each engine, so the second test serves the real page under a real policy and listens for the violations the engine reports.

## What a pass covers

- The generated runs of `osechi-provider.test.tsx`: themes over every key, values each test names, values that `isWritable` refuses for each reason, valid and refused selectors, a nonce or none, `withCssVariables` on, off or left out, and nested providers with palettes of their own.
- Two responses with different nonces, and in each installed engine the playground's page with scripts off, hydrated, and hydrated without the meta, each with the theme's style and the layout components' container-query styles and, once hydrated, the SDK's.

## What a pass does not cover

- A theme that changes after the first render. The provider's style follows it, and the browser keeps applying an element whose nonce it accepted once, but no test changes the theme.
- A page that renders a behaviour component outside every `OsechiProvider` before the first one inside it. The SDK caches the page's nonce at its first style, so a later meta comes too late.
- An adopted style sheet the SDK constructs, which it does only where the meta carries an empty nonce. No policy restricts one.
- Nested providers' palettes in a browser, which `packages/core/tests/colour-theme.browser.test.tsx` paints in Chromium, Firefox and WebKit outside this skill's run.
- The nonce of nested providers in a browser. The server test renders an inner provider with no `getStyleNonce` inside one that has it. Their primary, which `apps/playground/tests/button.e2e.ts` holds in the browser, is not a nonce matter.
- A theme style first created in the browser, after a theme or `withCssVariables` changes or on a client-side navigation. It takes what `getStyleNonce` gives in the browser, so a getter that reads only the request gives none there.
- A `<style>` written through `dynamic`, `<Dynamic>`, `innerHTML` or `insertRule`. The convention test finds only a JSX `<style>`, a created element and a style sheet, and no library source does these.
- A refusal with scripts off. The listener needs a script, so that row proves the theme by its computed value instead.
- Firefox and WebKit where they are not installed.
- The journey a user takes through it on the served page, which `verify-playground` drives in `.agents/skills/verify-playground/features/theme-and-nonce.md`.

## Reading a failure

- **The server test fails on a nonce.** A `<style>` in the markup does not carry the page's nonce: a run-time style was rendered without `LibraryStyle`, or `LibraryStyle` lost the provider's nonce.
- **The browser test fails on the nonces with an empty one at the end.** A style the SDK added carries no nonce. With the meta removed, `createBehaviour` no longer writes it, or the SDK reads its nonce from somewhere else now. Read `writeStyle` in the pinned SDK.
- **`refused` is not empty.** The engine dropped a style. The message names the directive and the sample.
- **The theme value differs.** The theme's style was dropped, or its selector or layer changed.
- **The generated test fails.** fast-check prints the theme, selector and nonce under `Counterexample`. Say which rule broke in the terms of the test's title.
- To replay one failure, add the printed `seed` and `path` to the parameters passed to `assertProperty`, run again, and remove them afterwards.

## When the change is intended

- A new theme key for a scale: add it to `scaleOfThemeKey` with the scale whose tokens it sets. The type and the generated test follow.
- A new theme key for one token, as the font keys are: add a row to `themeFonts`, with its path, its token and how it is read from the theme, and add it to the generator in `osechi-provider.test.tsx`, whose model reads `themeFonts`.
- A new run-time style in the library: render it with `LibraryStyle`, and add what it styles to the playground so the browser test sees it.
- Upgrading the SDK: read how `writeStyle` finds its nonce in the new version, and change `createBehaviour` with it before you rerun.
- Mutation check after editing covered code: run `node scripts/run-skill-checks.ts verify-run-time-styles --breaks`. Each break and why it must fail is in `checks.ts` beside this file.
