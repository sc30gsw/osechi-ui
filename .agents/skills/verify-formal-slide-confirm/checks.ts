import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/slide-confirm/SlideConfirm.tla.ts";
const slides = "packages/animated/src/internal-slide-states.ts";
const component = "packages/animated/src/SlideConfirm.tsx";
const page = "packages/core/tests/slide-confirm-model.browser.test.tsx";
const onThePage =
  "a SlideConfirm takes every step of its model from every state: what it shows, whether its handle slides, whether it asks for a second press, and how often its action ran";

const componentBreak = (name: string, why: string, replace: string, by: string) => ({
  name,
  why,
  edits: [{ file: component, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page] },
      expect: { fail: [{ file: page, test: onThePage }] },
    },
  ],
});

const slideBreak = (name: string, why: string, replace: string, by: string, rule: string) => ({
  name,
  why,
  edits: [{ file: slides, replace, with: by }],
  steps: [
    { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
  ],
});

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    slideBreak(
      "a handle that is let go on the way confirms",
      "A slide that stops early is a change of mind.",
      'isAtTheEnd ? "confirm" : undefined',
      '"confirm"',
      "onlyAHandleAtTheEndConfirms",
    ),
    slideBreak(
      "the click that ends a slide is a short press",
      "The browser sends a click after a slide, and nobody meant to press.",
      'return { slide: "resting", asks: undefined };\n  return',
      'return { slide: "resting", asks: "press" };\n  return',
      "onlyAShortPressAsksForASecondOne",
    ),
    slideBreak(
      "the press after a slide that sent no click is lost",
      "A touch slide sends no click, so the Enter that follows it is a press of its own.",
      'slide === "ignoresAPointerClick" && isFromAPointer',
      'slide === "ignoresAPointerClick"',
      "onlyAShortPressAsksForASecondOne",
    ),
    slideBreak(
      "a slide that is taken away goes on",
      "When the browser scrolls instead, the handle must go back.",
      'isHeld(slide) ? "ignoresAPointerClick" : slide',
      "slide",
      "aHandleThatSlidesIsHeld",
    ),
    componentBreak(
      "a slide to the end confirms nothing",
      "A slide to the end runs the action.",
      'if (step.asks === "confirm") arm.confirm();',
      "",
    ),
    componentBreak(
      "a short press asks for no second one",
      "A person who cannot slide has to learn that a second press confirms.",
      'if (step.asks === "press" && elements.button !== undefined) arm.pressShortly(elements.button);',
      "",
    ),
    componentBreak(
      "every click counts as one that a pointer made",
      "Enter after a touch slide is a press of its own.",
      "isFromAPointer: event.detail > 0",
      "isFromAPointer: true",
    ),
    componentBreak(
      "a press beside the handle does not end the wait for the click of a slide",
      "A finger that comes down again means the click that follows.",
      'if (!isOnTheHandle) take({ kind: "downBesideTheHandle" });',
      "void isOnTheHandle;",
    ),
    componentBreak(
      "Escape leaves the handle where it is",
      "A person who changes their mind in the middle of a slide can press Escape.",
      'if (key === "Escape") take({ kind: "lost" });',
      "void key;",
    ),
  ],
});
