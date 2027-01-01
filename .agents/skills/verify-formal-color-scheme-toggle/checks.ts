import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/color-scheme-toggle/ColorSchemeToggle.tla.ts";
const kernel = "packages/animated/src/internal-scheme-change.ts";
const changer = "packages/animated/src/internal-scheme-changer.ts";
const circle = "packages/animated/src/internal-circle.ts";
const covered = "packages/animated/src/internal-covered-presses.ts";
const replay = "packages/animated/tests/color-scheme-toggle-model.browser.test.tsx";
const page = "packages/animated/tests/color-scheme-toggle.browser.test.tsx";
const everyStep =
  "the toggle takes every step of the model's state graph, and shows the scheme the model says";
const pressAgain =
  "a click on the button while the circle grows counts, and the button keeps the focus";
const beside = "a click beside the button while the circle grows changes nothing";
const spreads =
  "a press spreads the new scheme from the middle of the button for as long as transitionDuration says";
const inAPopover =
  "a popover that holds the button stays open when the button is clicked or tapped while the circle grows";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = (file: string, test: string) =>
  ({
    run: { tool: "vitest", files: [file] },
    expect: { fail: [{ file, test }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [replay, page] },
  ],
  breaks: [
    {
      name: "a press while the circle grows is lost",
      why: "The picture of the page covers the button, so a press on it has to be handed on.",
      edits: [
        {
          file: kernel,
          replace: "growing: change.waiting === 1 };",
          with: "growing: false };",
        },
      ],
      steps: [modelRun("aCircleGrowsOnlyOnItsCover"), pageRun(page, pressAgain)],
    },
    {
      name: "a press on the button itself is handed on too",
      why: "It would count twice and leave the scheme as it was.",
      edits: [
        {
          file: kernel,
          replace: 'return place === "cover" && (',
          with: "return (",
        },
      ],
      steps: [modelRun("aPressOnTheButtonCountsOnce")],
    },
    {
      name: "a circle that ended is taken to grow on",
      why: "A later click on the page over the button would count as a press.",
      edits: [
        {
          file: kernel,
          replace: "  return { waiting: change.waiting, growing: false };",
          with: "  return change;",
        },
      ],
      steps: [modelRun("aCircleThatEndedIsOver")],
    },
    {
      name: "a circle that a newer one replaced ends the newer one",
      why: "A press while the newer circle grows would be lost.",
      edits: [
        {
          file: changer,
          replace: "      if (transition !== newest) return;\n",
          with: "",
        },
      ],
      steps: [pageRun(replay, everyStep)],
    },
    {
      name: "a press anywhere on the page counts",
      why: "Only a press over the button is a press on it.",
      edits: [
        {
          file: covered,
          replace: " || !isOver(button, event)",
          with: "",
        },
      ],
      steps: [pageRun(page, beside)],
    },
    {
      name: "the page hears the press that is handed on",
      why: "A popover that holds the button would take it for a press outside and close.",
      edits: [
        {
          file: covered,
          replace: "    event.stopImmediatePropagation();\n",
          with: "",
        },
      ],
      steps: [pageRun(page, inAPopover)],
    },
    {
      name: "the circle takes the time of the browser",
      why: "The circle has to take the time that transitionDuration gives.",
      edits: [
        {
          file: circle,
          replace: '{ duration, easing: "ease-in-out"',
          with: '{ duration: 250, easing: "ease-in-out"',
        },
      ],
      steps: [pageRun(page, spreads)],
    },
  ],
});
