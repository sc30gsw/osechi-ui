import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.carousel;
const autoplay = formalModels.carouselAutoplay;
const kernel = "packages/carousel/src/internal-carousel-states.ts";
const autoplaySource = "packages/carousel/src/internal-carousel-autoplay.ts";
const component = "packages/carousel/src/Carousel.tsx";
const differential = "tests/formal-carousel-differential.test.ts";
const page = "packages/carousel/tests/carousel-model.browser.test.tsx";
const mergedSteps = "packages/carousel/tests/steps-after-reset.browser.test.ts";
const moving = "packages/carousel/tests/carousel.browser.test.tsx";
const autoplayPage = "packages/carousel/tests/autoplay-model.browser.test.tsx";
const replay =
  "the carousel model takes, from each state it reaches, the slide shown, the focus and the calls that the kernel in packages/carousel/src/internal-carousel-states.ts gives for a press, a key and a call";
const pageReplay =
  "a carousel with loop false, vertical true and keys true takes every step of the model's state graph";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "tlc", model: autoplay },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page, mergedSteps, autoplayPage, moving] },
  ],
  breaks: [
    {
      name: "a key on an indicator stops at the ends",
      why: "The indicators are one list that wraps, whether the slides loop or not.",
      edits: [
        {
          file: kernel,
          replace: "count: heard.count, loop: true }",
          with: "count: heard.count, loop: false }",
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "an arrow at an end is not announced",
      why: "The app hears of every request for the next slide, at the last slide too.",
      edits: [
        {
          file: component,
          replace: "    announce(answer.announces);",
          with: "    if (moved) announce(answer.announces);",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "focus stays in a slide that is still coming into view",
      why: "A slide that has not arrived cannot take focus, so focus would be lost when the one it leaves goes out of view.",
      edits: [
        {
          file: component,
          replace: '    shown.dispatchEvent(new FocusEvent("focusin"));\n',
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [moving] },
          expect: {
            fail: [
              {
                file: moving,
                test: "{ArrowRight} moves focus with the slides while they are still moving",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a press of Next stops the slides",
      why: "The UI SDK stops the slides on every press, and only a press of a slide may stop them here.",
      edits: [{ file: autoplaySource, replace: "if (!isAsked) change.cancel();\n      else held", with: "held" }],
      steps: [
        {
          run: { tool: "vitest", files: [autoplayPage] },
          expect: {
            fail: [
              {
                file: autoplayPage,
                test: "a carousel with reduced motion false, stopOnInteraction true, stopOnFocusIn true and stopOnLastSnap false takes every step of the autoplay model's state graph",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model goes round without a loop",
      why: "Without a loop the last slide is an end, so the model's rule must fail when a press goes round.",
      edits: [
        {
          file: model,
          replace: "ELSE IF loop THEN Around(index, by) ELSE index",
          with: "ELSE Around(index, by)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "is violated" }] },
        },
        kernelRun,
      ],
    },
  ],
});
