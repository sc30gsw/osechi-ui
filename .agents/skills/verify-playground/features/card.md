# Card

A `Card` renders a `Paper` that lays out its content with a padding, and `Card.Section` reaches over that padding to the card's edge.

## Sub-features

- `card-live`: the card. `Wide padding`, `Row`, `Shadow` and `Border` each change one prop of it.
- `card-notice` and `card-photo`: sections that come and go with `Notice` and `Photo`. The photo is a link.
- `card-footer`: the last section.
- `Lines` changes `withBorder` of every section. `Inner padding` changes `inheritPadding` of every section but the photo, which stays at the card's edge.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Card` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Sections come and go, then each prop off and on.** `apps/playground/tests/card.e2e.ts` drives "sections reach the card's edges as they come and go, draw lines, take the card's padding, turn into a row and show the focus ring, and the card's thin edge gives way to a shadow and a border": it hides the rest of the page, captions the state before and after each switch, and measures which edges of the card each section reaches.
- **The server's page.** `apps/playground/tests/card.test.ts` opens the page with scripts off and on, and checks that the first section reaches the top of the card and the last its bottom.

## Gotchas

- `verify-component-spec` and `verify-visual-spec` hold the full prop, variable and look contracts; this drive proves them live on the hydrated playground page.
