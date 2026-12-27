import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.floatingIndicator;
const kernel = "packages/core/src/floating-indicator-states.ts";
const controller = "packages/core/src/create-floating-indicator.ts";
const differential = "tests/formal-floating-indicator-differential.test.ts";
const page = "packages/core/tests/floating-indicator.browser.test.tsx";
const replay =
  "the floating indicator model takes, from each state it reaches, the steps that the kernel in packages/core/src/floating-indicator-states.ts gives for another target, a resize, another order, the end of a slide and an indicator that is shown";
const firstPlace =
  "it renders nothing without a target or a parent, and takes its first place without a slide or a call";
const interrupted =
  "a slide that another interrupts goes on from where it is and reports one end";
const resized = "it follows a resize of its target and of its parent at once, with no call";
const pressed =
  "a press of a target of fractional size cuts no slide to it short, and the indicator comes to rest on its exact place";
const reordered =
  "it slides to its target when the target takes another place among the children";
const padded = "it follows a change of the padding of a parent of fixed size";
const turned = "a change of the direction of the page moves it at once";
const loops =
  "no report of a resize reaches the page as an error, with two indicators in a parent whose scroll bars come and go, and with one that takes part in the layout";
const gone = "once it is gone it leaves no observer, also in the frame after a resize";
const grown = "a target that grows with a new child is followed at once, with no call";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (test: string) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "the first place is slid to",
      why: "An indicator that comes in must not fly in from the corner of its parent.",
      edits: [
        {
          file: kernel,
          replace: "  if (last.place === undefined || place === undefined) return stillAt(place);",
          with: "  if (place === undefined) return stillAt(place);\n  if (last.place === undefined) return { place, sliding: true };",
        },
      ],
      steps: [kernelRun, pageRun(firstPlace)],
    },
    {
      name: "a slide left behind ends the one under way",
      why: "A slide that another one interrupts reports no end.",
      edits: [
        {
          file: kernel,
          replace: "  return now === slide ? stillAt(now.place) : now;",
          with: "  return slide.sliding ? stillAt(now.place) : now;",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a resize is slid to",
      why: "The indicator must not trail a target that grows.",
      edits: [
        {
          file: kernel,
          replace: "  return slides && !hidden ?",
          with: "  return !hidden ?",
        },
      ],
      steps: [kernelRun, pageRun(resized)],
    },
    {
      name: "a target that grows with a new child is slid to",
      why: "The change of the children is heard before the resize, and must not start a slide.",
      edits: [
        {
          file: kernel,
          replace: '(cause === "order" && hasOnlyMoved)',
          with: 'cause === "order"',
        },
      ],
      steps: [kernelRun, pageRun(grown)],
    },
    {
      name: "a jump leaves the browser's transition running",
      why: "The size and the place carry a transition, so a jump has to end the one a new place starts.",
      edits: [
        {
          file: controller,
          replace: "        for (const transition of slide) transition.cancel();\n",
          with: "",
        },
      ],
      steps: [pageRun(resized)],
    },
    {
      name: "a reading error of a pressed target ends the slide to it",
      why: "The place of a target that a press draws smaller is read in whole pixels, and its exact place comes later.",
      edits: [
        {
          file: kernel,
          replace: "last.sliding ? readingError : 0",
          with: "0",
        },
      ],
      steps: [kernelRun, pageRun(pressed)],
    },
    {
      name: "another order of the children is not heard",
      why: "A target that takes another place among its siblings has no other size, so no resize tells of it.",
      edits: [
        {
          file: controller,
          replace: 'new MutationObserver(() => look("order"))',
          with: "new MutationObserver(() => undefined)",
        },
      ],
      steps: [pageRun(reordered)],
    },
    {
      name: "the content box of the parent is not watched",
      why: "The padding of a parent of fixed size moves the target and resizes neither border box.",
      edits: [
        {
          file: controller,
          replace: '    contents.observe(parent, { box: "content-box" });\n',
          with: "",
        },
      ],
      steps: [pageRun(padded)],
    },
    {
      name: "the direction of the page is not heard",
      why: "Another direction moves the target and resizes nothing.",
      edits: [
        {
          file: controller,
          replace: 'attributeFilter: ["dir"]',
          with: 'attributeFilter: ["lang"]',
        },
      ],
      steps: [pageRun(turned)],
    },
    {
      name: "the observers go on while the indicator moves",
      why: "An indicator that takes part in the layout, or in the scrolled size of its parent, resizes what is watched, and the browser reports a loop.",
      edits: [
        {
          file: controller,
          replace: "    stop();\n    frame = view.requestAnimationFrame(start);\n",
          with: "",
        },
      ],
      steps: [pageRun(loops)],
    },
    {
      name: "the sizes are watched after the indicator has gone",
      why: "Each indicator that comes and goes would leave observers behind.",
      edits: [
        {
          file: controller,
          replace: "      stopWatching?.();\n",
          with: "",
        },
      ],
      steps: [pageRun(gone)],
    },
    {
      name: "the model has a slide left behind that ends the one under way",
      why: "The model's rule that a slide left behind never ends must fail when it does.",
      edits: [
        {
          file: model,
          replace:
            '  /\\ waits\' = waits \\ {"stale"}\n  /\\ UNCHANGED <<target, boxes, place, sliding, hidden, heard>>',
          with: '  /\\ waits\' = waits \\ {"stale"}\n  /\\ sliding\' = FALSE\n  /\\ heard\' = IF sliding THEN "end" ELSE heard\n  /\\ UNCHANGED <<target, boxes, place, hidden>>',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "aSlideLeftBehindNeverEnds is violated" }] },
        },
        kernelRun,
      ],
    },
  ],
});
