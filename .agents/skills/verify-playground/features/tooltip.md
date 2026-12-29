# Tooltip

A `Tooltip` shows a short label next to its target while the pointer or the keyboard focus is on it. `Tooltip.Group` lets the next tooltip skip its delay, and `Tooltip.Floating` stays beside the pointer.

## Sub-features

- `tooltip-save`: a Tooltip on a button. Each switch, `On the right`, `With arrow`, `In blue`, `On several lines` and `Wait`, changes one prop of it.
- `tooltip-staying`: a kept Tooltip whose switches turn off what closes it, slow it down and disable it.
- `tooltip-controlled`: a Tooltip that a checkbox shows on words in a line of text, with the side it is on written next to it, and one that starts shown.
- `tooltip-group`: three buttons in one `Tooltip.Group` with delays.
- `tooltip-press`: a Tooltip that a press shows and hides, on an element that a selector names.
- `tooltip-function`: a Tooltip shown from the start on a button that a function finds, and a `Tooltip.Floating`, shown from the start with an element as its label, on the same button.
- `tooltip-floating-card`: a `Tooltip.Floating` on an area, with switches for its place, colour, width and `disabled`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Tooltip` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Pointer, focus, Escape and each setting.** `apps/playground/tests/tooltip.e2e.ts` drives "the pointer and the keyboard focus show it, the pointer can rest on it, Escape hides it, and each setting changes it": it reads the role and the ARIA attribute, where the tooltip is, the arrow and the width.
- **A group.** The same file drives "in a Tooltip.Group the first tooltip waits and the next one does not".
- **A press.** The same file drives "a press shows and hides a tooltip that hears presses, on an element its selector names".
- **A function as `target`.** The same file drives "a target that a function finds has its tooltip from the start, and Tooltip.Floating follows the pointer beside it".
- **Beside the pointer.** The same file drives "Tooltip.Floating stays beside the pointer as it moves, and Escape hides it".

## Gotchas

- The tooltip of `tooltip-save` is in the portal `tooltip-portal`, and the floating one of `tooltip-function` in `tooltip-beside-portal`, and not in the section. The others are in place.
- The browser reports the pointer on a target only when the pointer moves, so move it away before a hover that must open the tooltip again.
- `verify-formal-tooltip` replays every show and hide; `verify-component-spec` holds the props, the placement and the look.
