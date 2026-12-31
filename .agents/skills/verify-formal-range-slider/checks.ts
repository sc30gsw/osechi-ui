import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/range-slider/RangeSlider.tla.ts";
const kernel = "packages/core/src/slider-pair.ts";
const component = "packages/core/src/RangeSlider.tsx";
const page = "packages/core/tests/range-slider-model.browser.test.tsx";
const replay =
  "every step the range slider model takes, from each of its settings, leaves the two thumbs where the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    {
      tool: "vitest",
      files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"],
    },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a pushed thumb goes past the end of the track",
      why: "The thumb that is pushed must stay in reach.",
      edits: [
        {
          file: kernel,
          replace: "return placed(end, next, clampTo(clampTo(other, span), reached));",
          with: "return placed(end, next + 1, clampTo(other, span));",
        },
      ],
      steps: [modelRun("Invariant theValuesStayInReach is violated")],
    },
    {
      name: "a press where both thumbs are takes the lower one at once",
      why: "The upper thumb could then never leave a value both share when nothing is pushed.",
      edits: [
        {
          file: kernel,
          replace: "return value === from ? undefined : value > to ? 1 : 0;",
          with: "return value === from ? undefined : 0;",
        },
      ],
      steps: [
        modelRun("Action property aDragFromASharedValueMovesTheThumbOnItsSide is violated"),
      ],
    },
    {
      name: "the component leaves out minRange",
      why: "The two values must keep the distance the app asks for.",
      edits: [
        {
          file: component,
          replace: "    minRange: props.minRange,\n",
          with: "    minRange: 0,\n",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the component forgets the thumb of a drag",
      why: "A drag that passes the other thumb must go on with its own.",
      edits: [
        {
          file: component,
          replace: "thumbs.moved ??= endNear(pair(), at);",
          with: "thumbs.moved = endNear(pair(), at);",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model lets a drag change its thumb",
      why: "The model's rule that a drag keeps its thumb must fail when it takes another.",
      edits: [
        {
          file: model,
          replace: "const end = held === 0 || held === 1 ? held : endNear(pair(), at);",
          with: "const end = endNear(pair(), at);",
        },
      ],
      steps: [modelRun("Action property aDragKeepsItsThumb is violated")],
    },
  ],
});
