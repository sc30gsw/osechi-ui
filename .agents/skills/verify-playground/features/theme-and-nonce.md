# Theme and nonce

Each response of the playground sends a Content Security Policy with a nonce of its own, and every `<style>` the page itself adds carries that nonce, in the server's markup and after hydration. The policy also accepts the `body {}` stylesheet a WebKit screenshot injects, by its hash. The theme a provider writes reaches the boxes under its selector, and a nested theme rethemes its island. The page's text keeps its own font, the library's components take the `--osechi-font-family` token, and the theme's font family reaches the components under its selector and not the text beside them.

## Sub-features

- `nonce-per-response` gives each page a nonce of its own in its `style-src`.
- `nonce-every-style` puts the page's nonce on every `<style>` the page itself adds, in the markup and after hydration, so the policy refuses none of those.
- `animation-sync-hash` lets the policy accept the `body {}` stylesheet a WebKit screenshot injects.
- `nonce-meta-lost` keeps the nonce on each `<style>` the page adds after hydration when no `<meta>` in its head carries the nonce.
- `theme-spacing` gives a box inside the provider's theme the padding the theme sets, and one outside it the default.
- `page-font` leaves the page's text in the browser's own font, since the playground sets none, and gives a button and a text input the font family of the `--osechi-font-family` token.
- `theme-font-family` gives the button inside the provider's theme the font family the theme sets, and the boxes inside and outside it the page's.
- `theme-nested-primary` rethemes the button, its hover and its light variant, the selected tab, the focused text input and the focus ring inside a nested theme.

## How to get to it (user POV)

- Open the page and read its `Content-Security-Policy` header.
- Read the boxes `Padding the provider's theme sets` and `Padding outside the provider's theme`, their padding and their font.
- Read the font of the page's text, of the `Default` button, of a text input and of the `Button under the provider's theme`.
- Read the components inside the nested theme islands.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Nonce per response.** Fetch the page twice. `apps/playground/tests/style-nonce.test.ts` drives "the server gives each page a nonce of its own, and every <style> in its markup carries it".
- **Development markup.** Fetch the Tabs section of the development page. `apps/playground/tests/dev/server-markup.e2e.ts` drives "the development server's SSR markup carries Tabs and the style nonce before hydration".
- **Every style on the page.** Open the page with scripts off, hydrated, and hydrated with the nonce's `<meta>` taken out of its head. `apps/playground/tests/style-nonce.e2e.ts` drives "every <style> on it carries the page's nonce, the policy refuses none, and the theme stays under its selector, where it sets a Box's padding".
- **Animation-sync hash.** Open the development page, inject `body {}` with no nonce, and read `securitypolicyviolation`. `apps/playground/tests/dev/csp.e2e.ts` drives "the policy accepts the animation-sync stylesheet a screenshot injects, and a hydrated page reports no refusal".
- **Page font and theme font.** Open the page with scripts on and off and read the font families. `apps/playground/tests/font-family.e2e.ts` drives the scripts-on case, and `apps/playground/tests/font-family.test.ts` keeps the scripts-off case.
- **Nested primary.** Read the components in a nested theme. `apps/playground/tests/button.e2e.ts` drives "a theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the focused text input and the focus ring".

## Gotchas

- With scripts off, the theme is proven by its computed value, because no listener runs.
- The test counts a refused `<style>` from the page's `securitypolicyviolation` events, and only on a hydrated page.
- `verify-run-time-styles` holds the nonce and the theme for generated themes, selectors and nonces.
