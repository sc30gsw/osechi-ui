# Blockquote

A `Blockquote` sets a quote beside a line in a colour, with a decoration above it and its source under it.

## Sub-features

- `blockquote-icon`: `Icon` gives and takes the decoration, and `Large icon` sets `iconSize`.
- `blockquote-color`: `Red` changes the line and the icon.
- `blockquote-cite`: `Source` gives and takes the source.
- `blockquote-text-wrap`: `Balanced lines` sets `textWrap`.
- `blockquote-unstyled`: `Unstyled` leaves the browser's own look of a `<blockquote>` element.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Blockquote` section near the end of the page.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch off, then on.** Read the text, the line and the icon's font size on both sides of each switch. `apps/playground/tests/blockquote.e2e.ts` drives "changes its icon and its line, drops the parts that hold nothing, and loses its line when it is unstyled".

## Gotchas

- `verify-component-spec` holds each prop and `verify-visual-spec` the colours in both schemes. This drive proves the quote on the hydrated page.
