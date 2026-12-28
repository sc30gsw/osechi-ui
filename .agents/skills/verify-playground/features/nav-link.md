# NavLink

A `NavLink` is a link of a navigation menu. With nested links it opens and closes them, as a button unless it has an `href`.

## Sub-features

- `nav-link-active`: a press on a page link makes it the active one.
- `nav-link-nested`: a click and Space open and close the nested links, on a button that holds its state and on a link whose app holds it. Closed links that are not kept are gone from the page.
- `nav-link-settings`: each switch, `Filled`, `Rail`, `Red`, `White text`, `Large`, `Square`, `One line`, `Guideline`, `No indent`, `Still chevron` and `Disabled`, changes one prop of the menu.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `NavLink` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Follow, open, close, then each setting off and on.** `apps/playground/tests/nav-link.e2e.ts` drives "a press opens and closes nested links, a page link becomes the active one, and each setting changes the menu": it hides the rest of the page, captions the state before and after each step, and reads the attributes, colours, sizes and text that change.
- **Press before the page is ready.** The same file drives "a press on a disabled link before the page hydrates does not reach the menu that holds it": it holds the scripts back, presses the disabled `Shipped` and the button `Reports`, and reads the counts once the page is hydrated.

## Gotchas

- Space on a `button` is its own click, so it counts once in "Reports heard". Space on a link with nested links opens them without a click.
- A disabled NavLink takes the press and does nothing with it, so the drive clicks it and presses Enter on it.
- A press fades the background in 100 ms, so the drive waits for the page to settle before it reads a colour.
