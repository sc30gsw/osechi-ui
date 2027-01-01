# AppShell

An `AppShell` keeps a header, a navbar, an aside and a footer around the content of an app.

## Sub-features

- `app-shell-pages`: the burger in the header hides and shows the navbar, and on a phone the navbar covers the content until a page is chosen.
- `app-shell-resize`: a drag of a handle, or an arrow key on it, resizes its section, a drag past the threshold hides the navbar, and a double click gives the first size back.
- `app-shell-settings`: each switch in the content changes one setting of the shell. `Cover the page` puts the shell over the whole window, where the page scrolls under the sections.
- `app-shell-server`: the server draws each section at its size, and hydration keeps the elements.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `AppShell` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Hide the navbar, drag, press keys, then each setting off and on.** `apps/playground/tests/app-shell.e2e.ts` drives "its sections come and go, take the size the user drags them to, and each setting changes them": it hides the rest of the page, captions the state before and after each step, and reads the places, sizes and colours that change.
- **Use it on a phone.** The same file drives "on a phone the navbar covers the content until a page is chosen", at a width of 390 px.
- **Load the page with its script held back.** The same file drives "the server draws the sections in their places, and hydration keeps them".

## Gotchas

- The shell of the section is `static`, so it scrolls inside its frame. Press `Cover the page` to see the `fixed` mode, which scrolls with the window.
- The caption covers the top of the page, so `focusOn` puts it at the bottom while the shell covers the window.
