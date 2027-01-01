# Breadcrumbs

A `Breadcrumbs` shows the path to the current page, with a separator between each two of its children. The app gives the links and marks the current page.

## Sub-features

- `breadcrumbs-path`: a folder that opens joins the path behind a separator, and a click on an earlier folder takes the later ones away with theirs.
- `breadcrumbs-separators`: each switch, `Arrows`, `Dots` and `Wide margins`, changes the separators.
- `breadcrumbs-ellipsis`: in the short path, one `Breadcrumbs.Ellipsis`, hidden from assistive technology, stands for the folders between the first and the current one, and `All folders` shows them.
- `breadcrumbs-collapse`: with `Collapsed` the long path keeps to one line, and a button with three dots opens a menu of the links that do not fit. An item of it presses its link. `From the end` hides the other end, and `More stay` keeps three breadcrumbs.
- `breadcrumbs-loaded`: paths whose folders are loaded, with the boundary around the path and inside it, show each folder once, also beside a boundary that settles to nothing or to several texts, or one that settles after the page is hydrated, and a folder that goes is cleaned up.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Breadcrumbs` section, or to `Breadcrumbs of loaded data` below it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open a folder, go back, then each setting off and on.** `apps/playground/tests/breadcrumbs.e2e.ts` drives "a folder opened joins the path behind a separator, a link goes back to its folder, each setting changes the separators, and an ellipsis stands for the folders between": it hides the rest of the page, captions the state before and after each step, and reads the parts of the path, the separators' text, icon and margins, and the ellipsis.
- **A path on one line.** The same file drives "a long path keeps to one line: the links that do not fit go into a menu, an item of it presses its link, and the settings choose which links stay".
- **Loaded folders.** `apps/playground/tests/breadcrumbs-loaded.e2e.ts` drives "a path of loaded folders shows each of them once with a separator between each two, and a folder that comes and goes is cleaned up". The development page of `apps/playground/tests/dev/dev-diagnostics.e2e.ts` hydrates after the folders have arrived, and fails on the hydration key miss that a misplaced element gives. A misplaced text gives none, so `apps/playground/tests/dev/breadcrumbs.e2e.ts` reads the same paths on the development page in "each path of loaded folders shows every folder once, and the page reports nothing while it hydrates".
- **Folders that arrive after hydration.** With the parameter `breadcrumbs-late-folders=NAME` the section adds two paths whose loaded folder the server holds back until a second request asks with `breadcrumbs-sent-folders=NAME`, and a path without loaded folders that a button changes. So the folders arrive when the test sends them, however slowly the page hydrates. `breadcrumbs-loaded.e2e.ts` and the development `breadcrumbs.e2e.ts` open that page: "a folder that arrives after the page is hydrated joins its path once, behind a separator", and in development "a folder that arrives after the page is hydrated joins its path once, and the page reports nothing". In both builds "a path that changes while another path still waits for its folder shows its new folders" presses the button before it sends the folders.

## Gotchas

- Each child stands in an element of its own, so a link's class is on the link and the class of the `breadcrumb` part is on the element around it.
- A breadcrumb that does not fit stays in the page with `display: none`, so its link keeps its handlers, and an item of the menu is a copy that presses it.
- A link of the path goes to the section itself, so a click adds `#breadcrumbs` to the address.
- The server draws what one `Loading` inside a path holds in one breadcrumb, without a separator. The page separates them once it is hydrated, or, when a `Loading` of this path still waits at that moment, once nothing more streams in anywhere on the page. A folder that the user opens in such a path before that joins the breadcrumb before it, and one that goes leaves an empty breadcrumb, until then.
- Separating moves each folder but the first of such a breadcrumb into one of its own, so a folder that has the focus at that moment loses it.
- A late `Loading` that holds the text of an inner boundary that has settled, and more text after it, draws that text twice. A plain `<nav>` does so too, so it comes from Solid.
