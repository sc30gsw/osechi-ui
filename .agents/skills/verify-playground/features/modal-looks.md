# Modal looks

A user opens four modals that show how a Modal can look: one with a switch for each look, one that grows with its content, one that fills a phone, and one whose body scrolls in the library's own scroll area.

## Sub-features

- `modal-looks-switches` changes the place, the padding, the shadow, the motion and the Close button of `Preferences`. The switches are the names in `apps/playground/src/sections/modal-look-setups.ts`.
- `modal-looks-grows` makes a modal with `size="auto"` wider each time `Add a column` is pressed.
- `modal-looks-phone` fills the page while it is at most 50em wide, and follows the page while the modal is open.
- `modal-looks-scroll` scrolls a long body in `ScrollArea.Autosize`, with its scrollbar over the header.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Modal looks` section.
- Press a switch, then `Open preferences`.
- Press `Open the growing modal`, `Open the modal that fills a phone` or `Open the modal with a scroll area`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each of the four.** `apps/playground/tests/modal-looks.e2e.ts` drives "looks change where the Modal is and how it is drawn", "a Modal as wide as its content grows with it", "a Modal fills a narrow page only, and follows it while it is open" and "the scrollbar of a scroll area in a Modal is over its header".

## Gotchas

- The modals are in place, inside the section. `Modal` has the switches of the behaviour, and its portal.
- The drive does not press `Close to the edges` and `Slow slide`. `Close to the edges` changes nothing on a wide page: it sets the space beside and below the modal on a narrow one.
- The scrollbar shows only while the pointer is over the modal.
