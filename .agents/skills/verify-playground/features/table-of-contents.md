# TableOfContents

A `TableOfContents` lists the headings of the page, marks the one the page is scrolled to and goes to a heading when its control is pressed.

## Sub-features

- `table-of-contents-follow`: a press, or Enter, on a control scrolls the page to its heading, and a scroll of the page moves the mark.
- `table-of-contents-settings`: each switch, `Filled`, `Light`, `Plain`, `Red`, `White text`, `Large`, `Square`, `No guideline`, `Wide steps`, `Fewer steps` and `Own text`, changes one prop of the list.
- `table-of-contents-read-again`: `Serving` adds a heading to the page, and `Read again` brings it into the list.
- `table-of-contents-server`: the server draws the list from `initialData`, and hydration keeps its elements.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `TableOfContents` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press, scroll, then each setting off and on.** `apps/playground/tests/table-of-contents.e2e.ts` drives "the list follows the page, a press goes to its heading, and each setting changes the list": it hides the rest of the page, captions the state before and after each step, and reads the attributes, colours, sizes and text that change.
- **Load the page with its script held back.** The same file drives "the server draws the list, and hydration keeps its elements and the focus on one of them".

## Gotchas

- The headings have a `scroll-margin-top` of 96 pixels, and `scrollSpyOptions.offset` is the same, so a heading a press goes to is the active one under the caption's banner.
- The recipe ends with one screen of empty space. Without it the last heading could not reach the top.
- A press fades the background in 100 ms, so the drive waits for the page to settle before it reads a colour.
