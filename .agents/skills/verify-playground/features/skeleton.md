# Skeleton

A `Skeleton` covers its children with a grey block while they load, and shows them in the same place once `visible` is `false`.

## Sub-features

- `skeleton-loading`: the `Loading` switch covers and shows the avatar, the name and the message. A covered part is `aria-busy`.
- `skeleton-motion`: the `Animate` switch moves or stops the highlight, `Right to left` turns its way round, and it stands still under reduced motion.
- `skeleton-shape`: `Circle` gives the avatar the width of its height and round corners, `Narrow and tall` sets `width` and `height` of the message, and `Rounded corners` sets its `radius`.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Skeleton` section below `Loader`.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each switch, before and after.** `apps/playground/tests/skeleton.e2e.ts` drives "the placeholder covers the message while it loads and shows it in the same place once loaded, and each setting changes it": it captions each switch and reads the size, the corner, the cover and the highlight on both sides.
- **Reduced motion.** The same file drives "the highlight stands still for a user who asks for reduced motion, and the placeholder stays".

## Gotchas

- The cover and the highlight are the root's `::before` and `::after`, so read them with the second argument of `getComputedStyle`. No element stands for them.
- The covered children stay in the accessibility tree and take focus, so a locator by role finds the link under the cover.
