# Browse stories

A reader opens the built Storybook, finds every component in the sidebar, and picks a story to see it rendered in the preview. The interface works in every engine, also where the engine has no idle callbacks, and reports no console error.

## Sub-features

- `browse-sidebar` lists every component of the build's story index in the sidebar.
- `browse-open-story` renders a story picked in the sidebar in the preview.
- `browse-idle-callbacks` gives the interface `requestIdleCallback` and `cancelIdleCallback`, from the manager entry where the engine has none.
- `browse-no-console-error` raises no console error or page error in the interface.

## How to get to it (user POV)

- Open the root of the static build.
- Click a component in the sidebar, then one of its stories.

## Driving it with the interface test

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Sidebar.** Open the build. `apps/storybook/tests/storybook-interface.e2e.ts` drives "the sidebar lists every component the story index holds".
- **Open a story.** Click a component and a story with a play function. `apps/storybook/tests/storybook-interface.e2e.ts` drives "a story picked in the sidebar renders in the preview, and its play function passes in the interactions panel".
- **Idle callbacks.** Open the build with both callbacks removed before load. `apps/storybook/tests/storybook-interface.e2e.ts` drives "the interface has requestIdleCallback and cancelIdleCallback" in the block "Storybook's own interface, built, opened where the engine has no idle callbacks".
- **Console.** Every test of `apps/storybook/tests/storybook-interface.e2e.ts` fails on a console error or page error, and `apps/storybook/tests/storybook-interface.e2e.ts` drives "the interface reports no console error" on a fresh load.

## Gotchas

- Storybook warns about its own deprecated story store. Warnings do not fail.
- A failure on the idle callbacks in the block without them means the manager entry, `apps/storybook/.storybook/manager.ts`, no longer runs or no longer adds one of them. A stuck accessibility panel or a console error on a changed arg follows from the same cause.
- On a console error, read the stack. An error from a story's own module is a story problem, and an error in Storybook's chunks after an upgrade is Storybook's.
- The development server is not driven.
- Only one story is opened in the interface. Every story runs as a test under `verify-story-contract`.
- `apps/storybook/tests/storybook-interface.test.ts` holds the package's scripts and the build's telemetry. Those hold the build, not a reader's path, and `verify-story-contract` keeps them.
