# QRCode

A `QRCode` draws a link or a text as a QR code, named by what it holds.

## Sub-features

- `qr-code-value`: a new value draws another code and gives it another name.
- `qr-code-logo`: a logo covers the middle of the code.
- `qr-code-look`: `size` and `color` set the width and the dark modules.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `QRCode` section. The buttons under the code change it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **The value and the settings.** Press each button. `apps/playground/tests/qr-code.e2e.ts` drives "is named by its link, and follows the link and its settings".

## Gotchas

- No engine here reads the drawn code with a camera. `packages/core/tests/encode-qr.test.ts` reads the modules back to the text instead, with a reader of its own.
- The background stays white and the modules black in the dark scheme, since many scanners read no inverted code.
