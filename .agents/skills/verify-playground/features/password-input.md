# PasswordInput

A `PasswordInput` takes a password, and an eye at its end shows and hides the letters.

## Sub-features

- `password-toggle`: a press of the eye, or Space on it, shows the letters and hides them again, and the field keeps the focus and the caret.
- `password-visible`: one value of the app shows and hides the letters of two fields.
- `password-tab`: Tab reaches the eye, unless `visibilityToggleFocusable` is false.
- `password-own-icon`: `defaultVisible` shows the letters at the start, and `visibilityToggleIcon` draws the app's icon.
- `password-disabled`: a disabled field has no eye.
- `password-press-area`: a press at the corner of the right section reaches the eye on a phone.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `PasswordInput` section below the textareas.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Eye.** Type into `Account password`, press the eye, go on typing, then hide the letters with the keyboard. `apps/playground/tests/password-input.e2e.ts` drives "show and hide the password with a press or a key, and the typing goes on in the field".
- **App and Tab.** Press the eye of `New password`, press Tab in `Passcode`, then press the dot of `Shared password`. `apps/playground/tests/password-input.e2e.ts` drives "two fields share what their app shows, one is out of the Tab order, one starts shown with its own icon, and a disabled one has no toggle".
- **Phone.** Press the corner of the field on a screen 390 pixels wide. `apps/playground/tests/password-input.e2e.ts` drives "a press at the edge of the right section still reaches the eye on a phone".

## Gotchas

- `getByLabel("password")` without `exact` also finds the eye, whose name holds the word.
