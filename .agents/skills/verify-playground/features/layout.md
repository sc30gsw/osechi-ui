# Layout

The layout sections show `Box` and the layout components with their style props, at widths below and from the `md` breakpoint, with scripts on and off.

## Sub-features

- `layout-style-props` ranks a component default below a style prop, a consumer class and a consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at `md`.
- `layout-space` keeps the height and width a `Space` is given as its minimum, unless `mih` or `miw` replaces it.
- `layout-center` puts its content in its middle, and an inline `Center` is an inline flex container.
- `layout-stack` lays its children out in a column with the `md` gap, or the gap and alignment it is given.
- `layout-group` lays its children out in a wrapping row, and with `grow` gives each an equal share. `wrap="balance"` evens out how full the rows of a `Group` or a `Flex` are in a browser that has `flex-wrap: balance`, one button each.
- `layout-flex` sets each flexbox property it is given, switches the responsive ones at `md`, and renders the element `component` names.
- `layout-container` centres itself at up to its size, its side padding inside that width, takes the whole width when fluid, and with the grid strategy puts its children in a middle column.
- `layout-simple-grid` takes the columns and spacing its breakpoints name, or with container queries the columns its container's width names.
- `layout-grid` gives each column the share of its row that `span` names, after an offset and in the order given.
- `layout-grid-row` keeps 24 columns of span 1 in one row, which a narrow screen scrolls sideways, and lets the page's `@container osechi-grid` rule reach a column only when `type="container"`.
- `layout-grid-look` counts the padding of a Grid and of its columns in their size, and drops the look of the columns with that of an `unstyled` Grid.
- `layout-grid-stream` holds the place of the Grid section's last column while the server still streams it, so the section is as tall before the column arrives as after, and nothing below it moves.
- `layout-grid-details` widens the gap between two columns, moves one column to the end of its row, keeps a column with no span as wide as its row when the grid counts 24 columns, lets a simple grid fill its row and gives its rows a height, one button each.

## How to get to it (user POV)

- Read the sections `Style props`, `Space`, `Center`, `Stack`, `Group`, `Flex`, with the list `Flex list`, `Container`, `Simple grid` and `Grid`.
- Press the buttons of the `Grid details` section.
- Widen the page from one pixel below `md` to `md`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Style props.** Open the page at each width with scripts on and off. `apps/playground/tests/box.e2e.ts` drives the scripts-on cascade cases, and `apps/playground/tests/box.test.ts` keeps the scripts-off case.
- **Each layout component.** `apps/playground/tests/layout.e2e.ts` drives the scripts-on Space, Center, Stack, Group, Flex, Container, SimpleGrid and Grid cases at each width, and `apps/playground/tests/layout.test.ts` keeps their scripts-off cases.
- **Full Grid row and named container.** `apps/playground/tests/grid-contracts.e2e.ts` drives the row of 24 columns beside one of 25, scrolls it on a narrow screen with the wheel and the left arrow key, and reads the page's `@container osechi-grid` outline with and without `type="container"`.
- **Grid details.** `apps/playground/tests/grid-details.e2e.ts` drives "a grid takes a gap between its columns and a place for one column, a column with no span takes the whole row, and a simple grid fills its row and takes a height for its rows".
- **Unstyled and padded Grid.** `apps/playground/tests/grid-contracts.e2e.ts` drives "given unstyled, drops the look of its columns too, so each is a block of its own row", "takes a string gap of 8 as 8 pixels and keeps its columns in one row" and "as wide as its parent and given padding, ends where its parent ends and keeps its padded columns in one row".
- **Stack's variables.** `apps/playground/tests/stack-contracts.e2e.ts` drives "given its three variables through vars, lays its children out by them over its props" and "takes a string gap of 24 as 24 pixels".
- **Stack's padding.** `apps/playground/tests/stack-contracts.e2e.ts` drives "as wide as its parent and given padding, ends where its parent ends and keeps its button inside the padding".
- **Streamed column.** Open the page with scripts off, where the fallback stays, and with scripts on, once the column has arrived. `apps/playground/tests/layout.test.ts` drives "the Grid section is as tall while its last streamed column is still on its way, as the page shows it with scripts off, as once the column has arrived, so nothing below it moves".
- **Group's contracts.** `apps/playground/tests/group-contracts.e2e.ts` drives "grows padded children to equal shares of one row", "takes a string gap of 8 as 8 pixels and keeps the shares of children that grow" and "follows --group-justify given through vars".
- **Balanced rows.** `apps/playground/tests/group-contracts.e2e.ts` and `apps/playground/tests/flex-contracts.e2e.ts` each drive "evens out its rows with wrap="balance" where the browser can, and wraps as before elsewhere".
- **Breakpoints.** `apps/playground/tests/layout.e2e.ts` drives "past the lg breakpoint, a Space's mih or miw from md still holds over its h or w" and "a page widened from one pixel below md to md passes the Box's checks and every layout check at md".
- **Container queries.** `apps/playground/tests/layer-order.test.ts` drives "a column a container query gives 6 of 12 takes about half its row, so the query's rule, outside every layer, outranks the column's own default".

## Gotchas

- Breakpoint widths come from the table, so the page is widened from one pixel below `md`.
- `verify-library-stylesheet` holds the cascade of generated style definitions beyond the props the sections give.
