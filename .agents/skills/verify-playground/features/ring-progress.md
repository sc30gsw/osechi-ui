# RingProgress

A `RingProgress` fills a ring with sections, or cuts it into segments.

## Sub-features

- `ring-progress-sections`: each section fills its share, and moves when its value changes.
- `ring-progress-tooltip`: a section's tooltip shows beside the pointer.
- `ring-progress-segments`: `segments` cuts the ring, and the ring reads as one value.
- `ring-progress-look`: `roundCaps`, `sectionGap`, `startAngle` and `thickness` change the drawing.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `RingProgress` section. The buttons under the ring change it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The sections and the settings.** Press each button and move the mouse over the green section. `apps/playground/tests/ring-progress.e2e.ts` drives "follows its sections and settings, and tells of a section beside the pointer".

## Gotchas

- Only a pointer shows a section's tooltip.
- `verify-component-spec` holds which part of the ring each section covers in three engines.
