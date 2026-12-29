# Avatar

An `Avatar` shows the picture at `src`. When `src` is empty or fails to load, a placeholder shows `children`, the initials of `name`, or an icon of a person. `color="initials"` takes a colour from the name, and `Avatar.Group` lays several over one another.

## Sub-features

- `avatar-live`: one avatar. The switches `Broken address`, `No address` and `Another person` change its `src`, and `Another person` and `No name` its `name`. `Colour of the name`, `Teal`, `Outline`, `Large` and `Small radius` change how it is drawn. The output beside `Failed loads` counts the calls of `imageProps.onError`.
- `avatar-group`: a group of two pictures, a link with initials and a count. `Wide overlap` sets its `spacing`.
- `avatar-counted`: a group of five with `max={3}`. `Everyone` takes `max` away, `Of twelve` gives a `total`, and `Own counter` draws the counter with `renderOverflow`.
- `avatar-variants`, `avatar-names`, `avatar-chosen-colours` and `avatar-sizes`: every variant and one of its own `gradient` and one of `autoContrast`, five names with the colours they give, the same names with `allowedInitialsColors`, and every named size with initials and with the icon.
- `avatar-failed-early`: an avatar whose `src` in the server's markup is broken, so it has failed before hydration. Only a page with the parameter `avatar-failed-early` shows it, because every other drive fails on an image that does not load.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Avatar` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/avatar.e2e.ts` drives "a picture that fails gives way to the initials, a new picture takes their place, and each prop changes how they are drawn": it hides the rest of the page, captions the state before and after each switch, and reads what is shown, its colours, size and corners, and the count of failed loads.
- **A group.** `apps/playground/tests/avatar.e2e.ts` drives "the avatars of a group lie over one another, by more with a wider spacing, and a link among them shows its focus ring".
- **A group with a counter.** `apps/playground/tests/avatar.e2e.ts` drives "a group shows as many avatars as max and counts the others, from total when it is given, in a counter the app can draw".
- **A failure before hydration.** `apps/playground/tests/avatar.e2e.ts` drives "a picture that failed before the page was hydrated gives way to the initials": it reads the broken `src` in the server's markup, then the initials on the hydrated page.

## Gotchas

- Every picture is a `data:` URL, so the drive needs no network.
- The placeholder replaces a failed picture a moment after the switch, so poll for it.
