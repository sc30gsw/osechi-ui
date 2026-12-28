# Colour scheme

A user picks the light or the dark scheme, follows the system's, toggles or clears the stored choice, and keeps it across pages of the same origin. The scheme is set before the page paints, and a section can force its own scheme.

## Sub-features

- `scheme-buttons` sets, stores, toggles and clears the scheme from each button of the section.
- `scheme-system` follows the system's scheme while the choice is `auto`, with scripts on and off.
- `scheme-stored` reads a stored scheme on load, and lets a change of the system's scheme move `auto`.
- `scheme-other-page` brings a scheme set or cleared on another page of the same origin to this one, and ignores a change of another key.
- `scheme-pre-paint` writes the scheme on `<html>` from the pre-paint script and then once from the provider, never the default between them, with the page's nonce on that script.
- `scheme-forced-section` writes the forced scheme on the `Forced dark scheme` section's own element, and its controls change nothing.
- `scheme-memory-manager` keeps the `Scheme held in memory` section's scheme in a manager held in memory, which holds the scheme its buttons set and gives the default back on a clear, while the page's own provider keeps its scheme in local storage.
- `scheme-hidden-boxes` shows and hides `lightHidden` and `darkHidden` by the nearest `data-osechi-color-scheme`, and resets a consumer's token override inside a nested scheme.

## How to get to it (user POV)

- Press `Light scheme`, `Dark scheme`, `Scheme of the system`, `Toggle the scheme` and `Clear the stored scheme`.
- Read the outputs `Chosen scheme` and `Computed scheme`.
- Read the `Forced dark scheme` section.
- Press `Dark in the memory section` and `Clear in the memory section` in the `Scheme held in memory` section.
- Open the page in a second tab of the same origin.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.
- Each test starts with empty storage in a context of its own.

- **Buttons.** Press each button of the section on a page with nothing stored. `apps/playground/tests/color-scheme.e2e.ts` drives "hydrated with nothing stored, the provider keeps auto and writes the system's scheme; each button sets, stores, toggles and clears it".
- **System.** Emulate each system scheme. `apps/playground/tests/color-scheme.test.ts` drives "with scripts off, auto follows the system: the tokens, color-scheme and lightHidden or darkHidden".
- **Stored.** Store a scheme, then open the page. `apps/playground/tests/color-scheme.e2e.ts` drives "hydrated with a scheme stored, the provider reads it, and a change of the system's scheme moves auto".
- **Other page.** Change the scheme on a second page. `apps/playground/tests/color-scheme.e2e.ts` drives "a scheme set, cleared, or cleared with the whole storage on another page of the same origin reaches this one through the storage event, and a change of another key does not".
- **Pre-paint.** Read the server's markup and block the client script. `apps/playground/tests/color-scheme.test.ts` drives "the server writes the page's scheme on <html> and, in <head>, one script with the page's nonce that sets the scheme before the page paints". `apps/playground/tests/color-scheme.e2e.ts` drives "with the client blocked, the pre-paint script alone sets the stored scheme" and "the scheme on <html> is written by the pre-paint script and then once by the provider, both times the stored scheme, or with nothing stored the system's, and never the default between them". `apps/playground/tests/color-scheme-script-contracts.e2e.ts` drives "a visitor who chose the dark scheme gets a dark page before any script of the app runs, and without the pre-paint script a light one".
- **Forced section.** `apps/playground/tests/color-scheme.e2e.ts` drives "a provider given forceColorScheme and getRootElement writes the forced scheme on its own element, its controls neither change, store nor clear a scheme, and it leaves <html> to the page's provider".
- **Memory manager.** Press the memory section's buttons, then the page's own. `apps/playground/tests/color-scheme-manager.e2e.ts` drives "a manager of the reference's shape holds the scheme a provider sets and gives the default back when it is cleared".
- **Storage failure.** Break localStorage before the page loads. `apps/playground/tests/color-scheme.e2e.ts` drives "with a storage that throws when it is read, the page still renders the default and each button still switches and clears it" and "with a storage whose every method throws, the page still renders the default and each button still switches and clears it".
- **Hidden in both.** Press the light and the dark button. `apps/playground/tests/color-scheme-hidden.e2e.ts` drives "a Box with both lightHidden and darkHidden stays hidden as the page switches between light and dark, where a Box with one of them shows in the other scheme".
- **Hidden over a display in `style`.** The same file drives "a Box with lightHidden and a display in its style is hidden in light and shows with that display in dark".
- **Hidden boxes.** Load the built stylesheet alone. `apps/playground/tests/color-scheme.e2e.ts` drives "with the built stylesheet alone, lightHidden and darkHidden follow the nearest data-osechi-color-scheme, the light scheme where no ancestor has one, and an element that is shown keeps the display a style prop gives it" and "with the built stylesheet alone, a consumer's override of a colour token on :root is reset inside a nested scheme, and reaches it once the consumer sets it on [data-osechi-color-scheme] too".

## Gotchas

- A wait of 30 s on the `data-osechi-color-scheme` attribute means the provider never wrote it.
- `revert-layer` in Firefox and WebKit is confirmed only where those engines are installed, which CI does.
- `verify-color-scheme` holds the token contrast in both schemes and the pre-paint script against a model.
