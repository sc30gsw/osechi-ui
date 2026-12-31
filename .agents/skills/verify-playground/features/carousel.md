# Carousel

A `Carousel` of `@osechi/carousel` shows one slide or a few of a row, and moves to the others by its two controls, its indicators, the arrow keys or a swipe.

## Sub-features

- `carousel-controls`: Next and Previous show the slide beside, and the one with no slide on its side is off.
- `carousel-indicators`: a press of an indicator shows its slide.
- `carousel-change`: the page hears the index of each new slide.
- `carousel-keys`: an arrow key pressed in a slide shows the next one and moves focus to it.
- `carousel-loop`: with `loop`, Previous on the first slide shows the last.
- `carousel-right-to-left`: with `dir="rtl"`, Next is on the left. A step can move several slides.
- `carousel-autoplay`: with `autoplay`, the slides move by themselves, wait under the mouse, and stop and start by their control.
- `carousel-progress`: a carousel starts at a later slide with `initialSlide`, and a progress bar of the page follows it through `getApi`. Its arrows have the icons, size, place and names the page gives, and each press is counted.
- `carousel-settings`: each switch, `Arrows`, `Arrow keys`, `From top to bottom`, `Sized by its own width`, `Gap added to the slide size` and `Moves by itself`, changes one prop of a carousel.
- `carousel-touch`: on a touch screen, a control is darker while it is pressed.

## How to get to it (user POV)

- Open the playground root page `/` and scroll to the `Carousel` section between the two sections of tabs and the theme. The `Carousel settings` section follows it.

## Driving it with the playground's tests

Preconditions:

- The Doctor in `../SKILL.md` passes.

- **Controls and indicators.** Press Next, then the last indicator. `apps/playground/tests/carousel.e2e.ts` drives "the controls and the indicators show other slides, and the page hears of each".
- **Arrow keys.** Focus the link in the first slide and press the right arrow. `apps/playground/tests/carousel.e2e.ts` drives "an arrow key pressed on a link in a slide shows the next slide and moves focus to it".
- **Loop.** Press Previous on the first slide. `apps/playground/tests/carousel.e2e.ts` drives "a carousel that loops goes from the first slide to the last".
- **Right to left.** Read where the controls are and press Next. `apps/playground/tests/carousel.e2e.ts` drives "a carousel read from right to left puts Next on the left and moves its slides by three".
- **Autoplay.** Point at the last carousel, then press its play control twice. `apps/playground/tests/carousel.e2e.ts` drives "a carousel that moves by itself waits under the mouse, and its control stops and starts it".
- **Progress bar.** Press each arrow, then `Back to the gate`. `apps/playground/tests/carousel-settings.e2e.ts` drives "a carousel starts at a later slide, and a progress bar of the page follows its slides".
- **Settings.** Press each switch. The same file drives "each setting of a carousel changes it at once".
- **Touch.** Hold Next down on a screen with no hover. `apps/playground/tests/carousel.e2e.ts` drives "a press on a touch screen darkens the control while it lasts". Only Chromium emulates such a screen; the other engines press with a mouse.

## Gotchas

- A full-page screenshot of Chromium can move a carousel to its first slide. Resizing the window does not. Take the screenshot of the window or of the element.
- The live region is empty until the browser has measured the slides, so a drive waits for its text before it presses.
- `verify-formal-carousel` replays every step of the model. `verify-component-spec` and `verify-visual-spec` hold the props, attributes and look.
