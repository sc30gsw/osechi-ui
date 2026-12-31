# Persona

A `Persona` shows a person: an avatar, a badge with their status on its edge, and up to four lines of text. `Persona.Avatar`, `Persona.Presence` and `Persona.Text` build the same from parts, in any order.

## Sub-features

- `persona-live`: one persona from props. `Picture` gives the avatar a `src`. `Busy` and `Travelling` change `presence`, and `Own words` its `labels`. `Text before` and `Text below` set `textPosition`. `Large persona`, `Square corners` and `Badge alone` set `size`, `radius` and `presenceOnly`.
- `persona-parts`: one persona from its parts, with the badge written first. `No badge part` takes the badge away.
- `persona-lines`: four centred lines of text below a large avatar.
- `persona-link`: a persona that is a link.
- `persona-badge-alone`: a badge with no avatar, though an avatar is given.
- `persona-team`: an avatar part with its own name, colour, corners and size.
- `persona-statuses`: every status.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Persona` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Each prop off, then on.** `apps/playground/tests/persona.e2e.ts` drives "each prop changes the avatar, the badge, its words and the place of the text".
- **The parts.** `apps/playground/tests/persona.e2e.ts` drives "the parts go to their places from any order, and stay there as one comes and goes".
- **A link.** `apps/playground/tests/persona.e2e.ts` drives "a persona that is a link has one name and one focus ring".

## Gotchas

- The words of a status are in the page but hidden from sight, so a caption tells what they are.
