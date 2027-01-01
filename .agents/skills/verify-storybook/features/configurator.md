# Configurator and docs pages

A reader opens a component's first story, or its docs page, and changes its props in the configurator beside the preview: the preview, the printed code and the Controls panel follow one state, and the docs page shows the configurator with no other story.

## Sub-features

- `configurator-to-panel` checks the `fullWidth` control in the Controls panel after the reader flips its switch in the canvas of `button--configurator`.
- `panel-to-configurator` brings `Saved again`, typed into the panel's `children` control, to the configurator's preview, its code and its `children` field.
- `docs-entries` gives every component a docs page, and the shared props' and the form's stories none.
- `docs-configurator` brings the `fullWidth` switch flipped on `button--docs` to the preview button's `data-block` attribute and the code, and lists no other story there.
- `docs-axe` leaves axe with no WCAG 2 A or AA violation on `button--docs` in the light and the dark scheme.
- `docs-layout` shows the first line of each docs page's code in the first screen at 1440 by 1000, and at 600 wide scrolls no page sideways and clips no props panel.

## How to get to it (user POV)

- Open a component in the sidebar; its first story is `Configurator`, and the `Docs` entry above it is its docs page.
- Open `?path=/story/button--configurator` or `?path=/docs/button--docs` directly.

## Driving it with the interface test

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Canvas to panel and back.** Flip `fullWidth` in the canvas, then type into the panel's `children`. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a control changed in the configurator's canvas changes the Controls panel, and a control changed in the panel changes the configurator's preview, code and field, one state".
- **Canvas text and code.** Empty the canvas's `children` and type again. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a text emptied and typed again in the configurator's canvas reaches its code and the Controls panel".
- **Default and Reset.** Move `gap` of `grid--configurator` to its default, then reset. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a slider moved in the configurator's canvas to the default leaves the code without the prop, and Reset puts the story's value back".
- **Docs entries.** `apps/storybook/tests/storybook-interface.test.ts` drives "every component the library exports has a docs page, and no other page of the story index has one".
- **Docs page.** Flip `fullWidth` on `button--docs`. `apps/storybook/tests/storybook-interface.e2e.ts` drives "on a component's docs page, which shows its configurator and no other story, a control changed in the configurator changes its preview and its code".
- **Docs page axe.** `apps/storybook/tests/storybook-interface.e2e.ts` drives "axe finds no violation of WCAG 2 A or AA on a component's docs page in the %s scheme" for `light` and `dark`.
- **Docs layout.** Open each docs page wide, then narrow. `apps/storybook/tests/storybook-interface.e2e.ts` drives "on the docs pages of %s at 1440 by 1000, the code's first line shows in the first screen beside the preview, and at 600 wide the page scrolls no sideways and clips no props panel", in one test per ten components, so that a tab lets go of its pages before Firefox runs out of memory.

## Gotchas

- The docs page renders in the preview frame, so the drive reads it through `#storybook-preview-iframe`.
- The dark scheme is the page's `data-osechi-color-scheme`; Storybook's own docs chrome keeps its light theme.
- WebKit logs an access-control error when a navigation cuts a pending `index.json` fetch, so the drive waits for the network to settle before it moves on.
- What the configurator prints and how its controls work is `verify-configurator`'s.
