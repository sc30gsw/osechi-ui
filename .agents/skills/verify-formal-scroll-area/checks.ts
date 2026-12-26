import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.scrollArea;
const kernel = "packages/core/src/scroll-area-states.ts";
const component = "packages/core/src/ScrollArea.tsx";
const differential = "tests/formal-scroll-area-differential.test.ts";
const page = "packages/core/tests/scroll-area-model.browser.test.tsx";
const turning = "packages/core/tests/scroll-area.browser.test.tsx";
const replay =
  "the scroll area model takes, from each state it reaches, the steps that the kernel in packages/core/src/scroll-area-states.ts gives for a scroll, a turn of the text, a scroll across, content that grows or shrinks and a measurement, in either direction and up to the pixel where an edge is reached";
const pageReplay =
  "every step but a turn that the scroll area model takes from the 11 states that measured steps reach, and the measurement after it, then every step after a change of the content, gives an Autosize area the place, the edges reported and the overflow told that the model says";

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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun, pageRun],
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
      steps: [kernelRun],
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
      steps: [kernelRun],
    },
    {
      name: "the model has a measurement that keeps an edge the area has left",
      why: "The model's rule that a measured area remembers only the edges it is at must fail when a measurement forgets nothing.",
      edits: [
        {
          file: model,
          replace: "  /\\ seenEnd' = (seenEnd /\\ AtEnd(place, overflows))",
          with: "  /\\ seenEnd' = seenEnd",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant aMeasuredAreaRemembersOnlyTheEdgesItIsAt is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model has a measurement that forgets an edge the area is at",
      why: "The model's rule that a measured area remembers each edge it is at must fail when a measurement forgets one.",
      edits: [
        {
          file: model,
          replace: "  /\\ seenStart' = (seenStart /\\ AtStart(place))",
          with: "  /\\ seenStart' = FALSE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Invariant aMeasuredAreaRemembersEachEdgeItIsAt is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
