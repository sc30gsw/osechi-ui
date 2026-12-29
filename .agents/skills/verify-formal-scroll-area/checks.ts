import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/scroll-area/ScrollArea.tla.ts";
const kernel = "packages/core/src/scroll-area-states.ts";
const component = "packages/core/src/ScrollArea.tsx";
const page = "packages/core/tests/scroll-area-model.browser.test.tsx";
const turning = "packages/core/tests/scroll-area.browser.test.tsx";
const pageReplay =
  "every step but a turn that the scroll area model takes from the 11 states that measured steps reach, and the measurement after it, then every step after a change of the content, gives an Autosize area the place, the edges reported and the overflow told that the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page, turning] },
  ],
  breaks: [
    {
      name: "an edge is reported at every scroll",
      why: "An edge is reported once until the area leaves it.",
      edits: [
        {
          file: kernel,
          replace: "end: now.end && !last.end };",
          with: "end: now.end };",
        },
      ],
      steps: [modelRun("anEdgeIsReportedOnceUntilTheAreaLeavesIt")],
    },
    {
      name: "a measurement reports nothing and forgets nothing",
      why: "Content that grows takes the area away from its end, so the next scroll there is reported.",
      edits: [
        {
          file: kernel,
          replace: "end: last.end && now.end };",
          with: "end: last.end };",
        },
      ],
      steps: [modelRun("aMeasureForgetsTheEdgesItHasLeftAlone")],
    },
    {
      name: "the component never forgets an edge",
      why: "ScrollArea keeps, after each measurement, only the edges it is at.",
      edits: [
        {
          file: component,
          replace: "      y: edgesStillHeld(lastEdges.y, edgesAt(y)),",
          with: "      y: lastEdges.y,",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the component keeps its edges when the text turns",
      why: "A turn moves the area to its other side, and the next scroll reports no edge it did not arrive at.",
      edits: [
        {
          file: component,
          replace: "      lastEdges = { ...lastEdges, x: edgesAt(atRest(extents.x)) };\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [turning] },
          expect: {
            fail: [
              {
                file: turning,
                test: "a change of direction reports no edge, and the scrolls after it report the edges they arrive at",
              },
            ],
          },
        },
      ],
    },
    {
      name: "right to left has the tolerances of left to right",
      why: "The far edge is reached within a pixel, and right to left the far edge is the left one.",
      edits: [
        {
          file: kernel,
          replace: "  return beginsAtEnd\n",
          with: "  return beginsAtEnd === undefined\n",
        },
      ],
      steps: [modelRun("eachEdgeIsReadWithinAPixelInBothDirections")],
    },
    {
      name: "the overflow is told at every measurement",
      why: "onOverflowChange is called only for a change.",
      edits: [
        {
          file: kernel,
          replace: "  return overflows !== told;",
          with: "  return overflows || told;",
        },
      ],
      steps: [modelRun("onlyAChangeOfTheOverflowIsTold")],
    },
    {
      name: "a change of the content is never measured",
      why: "The rule that every change of the content is measured must fail when nothing is owed the measurement.",
      edits: [{ file: model, replace: "/** @fair */\nexport const measure", with: "export const measure" }],
      steps: [modelRun("aChangeOfTheContentIsAlwaysMeasured")],
    },
  ],
});
