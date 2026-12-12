# Consumer styling

A consumer restyles the library's components from its own code: a plain class, a class named for a part, `styles` on a part, `unstyled`, props that change after the first render, a ref, and a theme on a subtree. The StyleX consumer does the same with classes and tokens that StyleX compiles.

## Sub-features

- `style-default` gives the `Default` button the library's background, text colour and height, the look each override starts from.
- `style-class` lets a consumer's plain class beat the library default it targets, and nothing else.
- `style-classes` lets a rule for the class that `classes.root` names beat the library's style on that part.
- `style-styles` lets `styles` on a part beat the library's style and the consumer's class on that part, closed and open.
- `style-unstyled` leaves an `Unstyled` button that looks like the `Plain button` the library does not style, with the stable class kept.
- `style-data-attributes` writes `variant`, `size`, `mod` and `attributes` as attributes of a `Box`'s root.
- `style-render-root` renders the link that `renderRoot` returns as a `Box`'s root, with the root's stable class.
- `style-theme-functions` puts on a `Box`'s root the classes, styles, vars and style that its functions give for the theme of the provider around it.
- `style-changed-props` brings a class and an attribute that change after the first render to each component's root, and a class that `classes` names to its part.
- `style-ref` gives a consumer's ref the root element of every component.
- `style-token-override` rethemes a subtree through a provider whose theme's `primaryColor` names another palette, scoped by `cssVariablesSelector`.
- `style-stylex-class` lets a StyleX class passed through `class` or an `Accordion`'s `classes.control` beat the library's background.
- `style-stylex-token` themes the components inside a wrapper, as a StyleX block that reads the primary's alias there sees.
- `style-layer-order` lets the consumer's own stylesheet come before the library's layer and still win, and lets a container query's rule outrank a column's default.

## How to get to it (user POV)

- Press `Emphasise`, which changes the classes of itself and of the `Follows` accordion.
- Read the `Default`, `Unstyled` and `Plain button` buttons and the `Styled parts` accordion.
- Read the `Data attributes` box, the `A link renderRoot renders` link and the `Theme functions` box.
- Read the `Overridden input` text input.
- In the StyleX consumer, read `StyleX class`, `Library default`, `StyleX control` and `Themed by primaryColor`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.
- The StyleX consumer builds, which the run's build step does.

- **Default look.** Read the `Default` button. `apps/playground/tests/button.e2e.ts` drives "a <button> named exactly Default is on the page and has the library's background, text colour and height", and `apps/playground/tests/consumer.test.ts` drives "depends on no StyleX build plugin".
- **Plain class.** Read the button and the text input that a consumer's class targets. `apps/playground/tests/button.e2e.ts` drives "a consumer's plain class beats the library default it targets, and nothing else", and `apps/playground/tests/text-input.e2e.ts` drives "a consumer's plain class beats the library's background, and the height stays the library's".
- **Class for a part.** Read the button that `classes.root` names. `apps/playground/tests/button.e2e.ts` drives "a consumer's rule for the class that classes.root names beats the library's style it targets, and nothing else".
- **Styles on a part.** Open `Styled parts`. `apps/playground/tests/accordion.e2e.ts` drives "styles on a part beats the library's style and the consumer's class on that part, closed and open", and with scripts off `apps/playground/tests/accordion.test.ts` drives "scripts off: a part's styles beat the library and the consumer's class on an Accordion's control".
- **Unstyled.** Compare `Unstyled` with `Plain button`. `apps/playground/tests/button.e2e.ts` drives "unstyled leaves a button that looks like a button the library does not style, and keeps the stable class".
- **Data attributes and renderRoot.** Read the `Data attributes` box and the `A link renderRoot renders` link with scripts off and on. `apps/playground/tests/box.test.ts` drives "writes variant, size, mod and attributes on its root, and renders the link renderRoot returns as its root".
- **Theme functions.** Read the `Theme functions` box with scripts off and on. `apps/playground/tests/box.test.ts` drives "puts the classes, styles, vars and style its functions give for the provider's theme on its root".
- **Changed props.** Press `Emphasise`. `apps/playground/tests/consumer.e2e.ts` drives "a class and an attribute that change after the first render reach each component's root, and a class that classes names reaches its part".
- **Ref.** `apps/playground/tests/consumer.e2e.ts` drives "a consumer's ref receives the root element of every component".
- **Token override.** `apps/playground/tests/consumer.e2e.ts` drives "a consumer rethemes a subtree by a provider whose theme's primaryColor names another palette, scoped by cssVariablesSelector".
- **StyleX consumer.** Open the StyleX consumer's page, with its stylesheets in the bundle's order and with the library's loaded again after every other. `apps/stylex-consumer/tests/stylex-consumer.e2e.ts` drives "a consumer's StyleX class passed through class beats the library's background on a component, and nothing else", "a consumer's StyleX class passed through an Accordion's classes.control beats the library's background on that part" and "a provider whose theme's primaryColor names another palette, scoped to a wrapper by cssVariablesSelector, themes the library's components inside it".
- **Layer order.** Read the bundle and a page that links the library's stylesheet in the head and after the markup. `apps/playground/tests/consumer.test.ts` drives "gets its own stylesheet before the library layer in the bundle", and `apps/playground/tests/layer-order.test.ts` drives "a column a container query gives 6 of 12 takes about half its row, so the query's rule outranks the column's own default".

## Gotchas

- Only `Emphasise` and `Follows` change after the first render. Every other override is read as the server rendered it and as the page hydrated it.
- A stylesheet imported into a consumer's own layer is pinned, not covered. `apps/playground/tests/layer-order.test.ts` drives "with the library's stylesheet imported into a consumer's own layer after the markup, which the library does not cover, a column a container query gives 6 of 12 takes its whole row".
- The StyleX consumer's test opens its page without `opened`, so its console is not read.
- `verify-component-contract` and `verify-library-stylesheet` hold the same promises for generated props and styles, beyond the values the playground renders.
