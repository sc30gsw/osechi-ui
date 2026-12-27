# Breadcrumbs

A `Breadcrumbs` shows the path to the current page, with a separator between each two of its children. The app gives the links and marks the current page.

## Sub-features

- `breadcrumbs-path`: a folder that opens joins the path behind a separator, and a click on an earlier folder takes the later ones away with theirs.
- `breadcrumbs-separators`: each switch, `Slashes`, `Dots` and `Wide margins`, changes the separators.
- `breadcrumbs-loaded`: paths whose folders are loaded, with the boundary around the path and inside it, show each folder once, also beside a boundary that settles to nothing or to several texts, and a folder that goes is cleaned up.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Breadcrumbs` section, or to `Breadcrumbs of loaded data` below it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Open a folder, go back, then each setting off and on.** `apps/playground/tests/breadcrumbs.e2e.ts` drives "a folder opened joins the path behind a separator, a link goes back to its folder, and each setting changes the separators": it hides the rest of the page, captions the state before and after each step, and reads the parts of the path and the separators' text, icon and margins.
- **Loaded folders.** The same file drives "a path of loaded folders shows each of them once with a separator between each two, and a folder that comes and goes is cleaned up". The development page of `apps/playground/tests/dev/dev-diagnostics.e2e.ts` hydrates after the folders have arrived, and fails on the hydration key miss that a misplaced element gives. A misplaced text gives none, so `apps/playground/tests/dev/breadcrumbs.e2e.ts` reads the same paths on the development page in "each path of loaded folders shows every folder once, and the page reports nothing while it hydrates".

## Gotchas

- Each child stands in an element of its own, so a link's class is on the link and the class of the `breadcrumb` part is on the element around it.
- A link of the path goes to the section itself, so a click adds `#breadcrumbs` to the address.
- The server draws what one `Loading` inside a path holds in one breadcrumb, without a separator. The page separates them as soon as it is hydrated.
