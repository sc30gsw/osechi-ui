# autofocus

A control given `autofocus` takes the focus when it comes on the page.

## Sub-features

- `autofocus-later`: a reply field and a `Day` that each come on the page at a press of a button, and leave at the next.
- `autofocus-server`: with `?reply` in the address, the server draws the reply field, so the browser alone answers its `autofocus`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Autofocus` section below the `PinInput` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Coming on the page.** `apps/playground/tests/autofocus.e2e.ts` drives "takes the focus each time it comes on the page".
- **Before the script runs.** `apps/playground/tests/autofocus.e2e.ts` drives "that the server drew leaves the focus where the user put it before the page's script ran".

## Gotchas

- `?section=AutofocusSection&reply` shows the section alone, so that no other section moves the focus.
