# FileSize

`FileSize` writes a number of bytes as text, with no element around it, and `formatBytes` gives the same text to code.

## Sub-features

- `file-size-value`: a number of bytes is written in the unit that fits, and nothing without a number.
- `file-size-settings`: the size is counted by 1024, in bits, with the unit as a word or with no space, in whole numbers, and in German.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `FileSize` section.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Value.** Type a number in `Bytes`, then empty it, and read the text above and the accessible name of `Download`. `apps/playground/tests/file-size.e2e.ts` drives "typing a number of bytes writes it in the unit that fits, in the text and in the name of the button".
- **Settings.** Switch each checkbox on and off, and read the text. The same file drives one test for each setting, such as "Count by 1024 writes the size as 1.38 MiB when it is switched on, and as before when it is switched off".

## Gotchas

- `FileSize` has no element, so a test reads the text of the element that holds it.
- Some languages put a no-break space before the unit.
- `verify-component-spec` holds its props.
