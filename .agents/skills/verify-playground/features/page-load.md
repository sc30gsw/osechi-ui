# Page load

A user who opens the playground gets markup the server rendered with the library's classes, a page that is styled and usable with scripts off, and a page that hydrates, loads its stylesheets and reports nothing to the console. The development build renders the same page with no diagnostic of Solid's from our own code.

## Sub-features

- `load-server-markup` sends each part's stable class, a closed `<dialog>`, and the consumer's own stylesheet before the library's layer.
- `load-scripts-off` keeps the accordions as the server rendered them, a modal that stays closed, a text input with the library's background, and a `Default` button with the library's look.
- `load-hydrated` marks `<html>` with `data-hydrated` once the client has hydrated the page, and a test acts on the page only once its document has also finished arriving.
- `load-stylesheets` waits until every stylesheet the page links has loaded and can be read, however late it arrives.
- `load-only-library-styles` adds no style before a script runs but the library's own, which it marks, and after hydration and after clicks and keys holds no rule, style, class or inert element but what the library, the SDK in its own layer and the app give.
- `load-console-clean` fails a test on any console error, warning or page error of a page opened through `opened`, but the message the test gives as `reportsToTheConsole`.
- `load-dev-build` renders the page with Solid's development build, which reports no diagnostic from our own code, in the browser's console or in what the server prints.

## How to get to it (user POV)

- Open the root URL with scripts on. The heading `Osechi playground` shows.
- Open the root URL with scripts off.
- Open the root URL of the development server.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.
- No server that this run did not start serves `apps/playground/dist`.

- **Server markup.** Fetch the page and read its bytes. `apps/playground/tests/consumer.test.ts` drives "gets server-rendered markup whose parts carry their stable classes, and no Modal, which its portal adds in the browser" and "gets its own stylesheet before the library layer in the bundle".
- **Scripts off.** Open the page with JavaScript disabled. `apps/playground/tests/accordion.test.ts` drives "the modelled and kept accordions start with every item closed, the styled one with the app's value open, and the section has its link" with scripts off, `apps/playground/tests/modal.test.ts` drives "a page whose Modal is open on load holds no dialog with scripts turned off", `apps/playground/tests/text-input.test.ts` drives "a text input has the library's background with scripts turned off", and `apps/playground/tests/button.test.ts` drives the `Default` button with scripts off.
- **One section.** Open `/?section=BadgeSection`, naming a file of `apps/playground/src/sections`, and repeat `section` for more. The page holds those sections alone, before and after hydration. `apps/playground/tests/section-alone.e2e.ts` drives "holds those sections alone, in the page's order, as served and once hydrated". Every test file that calls `showsOnly` from `apps/playground/tests/support/shows-only.ts` opens its pages this way.
- **Hydrated.** Open the page and wait for `data-hydrated` and the rest of the document. Every test that opens the page through `opened(page, url, "hydrated")` drives it. `apps/playground/tests/opening.test.ts` drives "a page whose <html> has not arrived yet is waited for until it is hydrated". `apps/playground/tests/tabs-protocol.e2e.ts` drives "on a page that streams the rest of its document after its client script has marked it hydrated, the drive acts only once the document has arrived, so no late chunk moves the page under a click", "on a page whose client script never hydrates it, the drive fails by saying that the page did not become ready", "on a page whose client script throws before it hydrates it, the drive fails by saying that the page did not become ready, with the error the page raised" and "at an address that refuses the connection, opening fails with the navigation's own error and not as a page that did not become ready".
- **Only the library's styles.** Read the page's style sheets before and after its script runs. `apps/playground/tests/behaviour-seam.e2e.ts` drives "before a script runs the page adds no style but the library's own, which it marks, and after it the page holds no rule, style, class or inert element but what the library, the SDK in its own layer, among them the hidden rule as the build reads it from the SDK, and the app give, and the linked stylesheet orders the SDK's layer before the library's", "after clicks and keys on the tabs, the page still holds no rule, style, class or inert element but what the library, the SDK in its own layer and the app give", "the library's stylesheet alone, with no behaviour component mounted, leaves a hidden element of another library, whose class holds the stable class prefix only inside a word, to the display its style gives, and keeps hidden a part with a class that starts with the stable class prefix, first or after another class, when its style gives it a display" and "a hidden element that a style prop gives a display stays hidden, and one hidden until found is left to the browser".
- **Stylesheets.** Open the page until `stylesheetsLoaded`. `apps/playground/tests/primitives-hydration.e2e.ts` drives "a page opened until stylesheetsLoaded has every stylesheet loaded, so a test that reads its layout reads it styled, however late the stylesheet arrives" and each way a stylesheet fails to arrive.
- **Console.** Open a page that reports to its console. `apps/playground/tests/console-check.test.ts` drives "lists each console warning and error and each page error of a page opened through opened" and "leaves out the one message opened was given as reportsToTheConsole, and lists the others". `apps/playground/tests/support/console-check.ts` then holds every other test of the node project to a clean console.
- **Development build.** Open the development server's page and the diagnostic probe. `apps/playground/tests/dev/dev-diagnostics.e2e.ts` drives "the page reports no console error or warning, nor a diagnostic of Solid's development build from our own code, in part %s of its sections", "the page reports no console error or warning, nor a diagnostic of Solid's development build from our own code, while its Accordion, Modal, TextInput, primitives and Tabs are used", "prints its address, and the report Solid's development build makes of the diagnostic probe" and "prints no error, warning or diagnostic of Solid's from our own code while it renders the page". `apps/playground/tests/dev-server.test.ts` drives "the development server forwards no console of a browser page to its own output, even when an agent runs it, so what it prints is only its own".

## Gotchas

- `opened` is the only way in. A test that calls `goto` itself fails `tests/rules/playground-verification-conventions.test.ts`.
- A page meant to report to its console names the message as `reportsToTheConsole`, and says why in the test's name.
- `the page did not become ready` ends with what the page said. A page error there is usually the cause.
- The console of the StyleX consumer's page is not read, because its test opens the page without `opened`.
- `apps/playground/tests/dev-diagnostics.test.ts` also holds each upstream exception to a diagnostic that is still reported and to its expiry date. Those are not user paths.
- `tests/solid-diagnostics.test.ts` holds the reader of what the development server prints, on a fixture `SERVER_WRITE` report under `<Grid.Col>`.
