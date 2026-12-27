import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.floatingIndicator;
const kernel = "packages/core/src/floating-indicator-states.ts";
const controller = "packages/core/src/create-floating-indicator.ts";
const moves = "packages/core/src/floating-indicator-moves.ts";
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
const moved = "it follows a target moved by its own margin, with no slide and no call";
const movedOnBoth = "it follows a target that moves 30 px to the right and -8 px down at once";
const reordered =
  "it follows the next move too when the children take another order 2 frames after a choice";
const observed =
  "it keeps no more observers while a list in the parent scrolls, and none once it is gone";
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
      name: "only a resize of the target or the parent is heard",
      why: "A target moves for many reasons, and most come with no resize of either.",
      edits: [
        {
          file: moves,
          replace: "pairsOf(target, parent).flatMap(",
          with: "pairsOf(target, parent).slice(0, 0).flatMap(",
        },
      ],
      steps: [pageRun(moved)],
    },
    {
      name: "one window hears both axes",
      why: "A move that gains on one axis what it loses on the other keeps the seen part of the target the same.",
      edits: [
        {
          file: moves,
          replace: 'axis === "down" ? root.top - box.top - box.height / 3 : endless',
          with: "root.top - box.top - box.height / 3",
        },
        {
          file: moves,
          replace: 'axis === "across" ? root.left - box.left - box.width / 3 : endless',
          with: "root.left - box.left - box.width / 3",
        },
      ],
      steps: [pageRun(movedOnBoth)],
    },
    {
      name: "a change that is read elsewhere leaves the watch on the old place",
      why: "Whatever tells of the change, the watch has to start again, or it is deaf to the next move.",
      edits: [
        {
          file: controller,
          replace: "    if (hasChanged) watch?.restart();\n",
          with: "",
        },
      ],
      steps: [pageRun(reordered)],
    },
    {
      name: "a stopped watch goes on",
      why: "Firefox and WebKit deliver reports of an observer that is disconnected, and each would make another one.",
      edits: [
        {
          file: moves,
          replace: "        if (observer !== current) return;\n",
          with: "",
        },
        {
          file: moves,
          replace: "if (observer === current && entry)",
          with: "if (entry)",
        },
      ],
      steps: [pageRun(observed)],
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
