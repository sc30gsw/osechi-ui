# Theme and nonce

Each response of the playground sends a Content Security Policy with a nonce of its own, and every `<style>` on the page carries that nonce, in the server's markup and after hydration. The theme a provider writes reaches the boxes under its selector, and a nested theme rethemes its island.

## Sub-features

- `nonce-per-response` gives each page a nonce of its own in its `style-src`.
- `nonce-every-style` puts the page's nonce on every `<style>` in the markup and on the page, so the policy refuses none.
- `nonce-meta-lost` keeps the nonce on each `<style>` the page adds after hydration when no `<meta>` in its head carries the nonce.
- `theme-spacing` gives a box inside the provider's theme the padding the theme sets, and one outside it the default.
- `theme-nested-primary` rethemes the button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring inside a nested theme.

## How to get to it (user POV)

- Open the page and read its `Content-Security-Policy` header.
- Read the boxes `Padding the provider's theme sets` and `Padding outside the provider's theme`.
- Read the components inside the nested theme islands.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Nonce per response.** Fetch the page twice. `apps/playground/tests/style-nonce.test.ts` drives "the server gives each page a nonce of its own, and every <style> in its markup carries it".
- **Every style on the page.** Open the page with scripts off, hydrated, and hydrated with the nonce's `<meta>` taken out of its head. `apps/playground/tests/style-nonce.test.ts` drives "every <style> on it carries the page's nonce, the policy refuses none, and the theme stays under its selector, where it sets a Box's padding".
- **Nested primary.** Read the components in a nested theme. `apps/playground/tests/button.test.ts` drives "a theme's primaryColor re-themes the Button, its hover and its light variant, the selected tab, the open disclosure, the focused text input and the focus ring".

## Gotchas

- With scripts off, the theme is proven by its computed value, because no listener runs.
- The test counts a refused `<style>` from the page's `securitypolicyviolation` events, and only on a hydrated page.
- `verify-run-time-styles` holds the nonce and the theme for generated themes, selectors and nonces.
