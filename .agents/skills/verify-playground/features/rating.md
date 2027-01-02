# Rating

A `Rating` lets a user give a number of stars, or shows one. The section holds a rating that the app keeps and that can be cleared, one of half stars, one with faces, an average that only shows, a disabled one, and one in a form.

## Sub-features

- `rating-press`: a mouse shows the stars up to it, a press rates, and with `allowClear` a press on the same star clears.
- `rating-keys`: the arrow keys show the next part of a star, and Space or Enter asks for it.
- `rating-symbols`: symbols of the app stand in place of the stars.
- `rating-read-only`: a rating that only shows is an image with a name.
- `rating-form`: a form sends the rating, and its reset brings back the first one.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Rating` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Press.** Move over the stars of the tea, press the fourth twice. `apps/playground/tests/rating.e2e.ts` drives "a mouse shows the stars up to it, a press rates, and a press on the same star clears".
- **Keys.** The same file drives "the arrow keys show the next half star, and Space asks for it".
- **Symbols and form.** The same file drives "own symbols, an average that only shows, and a form that sends the rating and takes it back".
- **Agent.** On the development page, whose sections `AgentFields` holds, ask an agent to rate `The tea`, then the disabled `Last year`. `apps/playground/tests/dev/agent-presses.e2e.ts` drives "rates, and is told that a disabled Rating takes none".

## Gotchas

- Each part of a star has a radio of its own over it, see-through, so press the radio and not the star.
- An arrow key does not rate: the checked radio stays the one of the rating there is.
- `verify-formal-rating` holds which stars show and what the app is told, and `verify-component-spec` the parts and props.
