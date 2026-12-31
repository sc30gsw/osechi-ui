# Drawer

A user opens the `Places` Drawer at the left, the right, the top or the bottom of the page. A finger or the mouse pulls it back to that side to close it, and the app's own record follows. Switches of the section turn the pull off, show the bar that pulls it, fit it to its content, keep it away from the sides, fill the page, keep it open on Escape, put a long list or a scroll area in it, and slow its movement.

## Sub-features

- `drawer-sides` opens it against each of the four sides of the page.
- `drawer-pull-back` goes back to its place when it is let go after a short pull.
- `drawer-pull-close` closes when it is pulled far, and tells the app.
- `drawer-scroll-first` scrolls the list inside it first, and lets itself be pulled once the list is at its top.
- `drawer-pull-off` stays where it is with `Pull to close` off, and closes on Escape.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Drawer` section.
- Press `Open at the left`, `Open at the right`, `Open at the top` or `Open at the bottom`, and pull the Drawer to that side.
- Press a switch above those buttons first to change the Drawer that they open.
- Read the paragraph that starts `The app records the drawer as`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

`apps/playground/tests/drawer.e2e.ts` isolates the section with `focusOn` and captions each state before and after, as `features/README.md` asks.

- **Pull it at each side.** `drawer.e2e.ts` drives "opens at each side of the page, goes back when it is pulled a little and closes when it is pulled far".
- **A long list, and the pull off.** `drawer.e2e.ts` drives "scrolls a long list before it lets itself be pulled, and with its pull off stays under the mouse".
- **Refs.** `apps/playground/tests/consumer.e2e.ts` drives "a consumer's ref receives the root element of every component".

## Gotchas

- The tests pull with the mouse. A finger adds the browser's own scrolling, which no test here drives.
- A pull that is let go while the mouse still moves is a flick, and closes the Drawer however short it is. `pullTo` holds still before it lets go.
- The switches `Handle`, `Handle inside`, `Fit the content`, `Away from the sides`, `Whole page`, `Whole page on a phone`, `Escape closes`, `Scroll area` and `Slow` have no test here. The function spec of `Drawer` in `packages/core/spec/Drawer.ts` holds what they set.
