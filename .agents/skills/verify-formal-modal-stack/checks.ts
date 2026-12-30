import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/modal-stack/ModalStack.tla.ts";
const kernel = "packages/core/src/modal-stack.ts";
const page = "apps/playground/tests/modal-stack.model.e2e.ts";
const provider = "packages/core/src/modal-stack-provider.tsx";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "e2e", files: [page], timeoutMs: 600_000 },
  ],
  breaks: [
    {
      name: "Modal.Stack covers no Modal",
      why: "A Modal under the top one is inert and drawn as a card, which Modal.Stack decides with depthOf.",
      edits: [
        {
          file: provider,
          replace: "        depthOf: (id) => depthOf(stack(), id),",
          with: "        depthOf: () => 0,",
        },
      ],
      steps: [
        {
          run: { tool: "e2e", files: [page], timeoutMs: 600_000 },
          expect: {
            fail: [
              {
                file: page,
                test: "in the playground's Modal stack, with Account open, open Settings: with Account, then Settings open",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the stack follows the order the Modals are written in",
      why: "A Modal that is already open keeps its place, and one that opens goes on top, wherever each is written.",
      edits: [
        {
          file: kernel,
          replace: "    ...stack.open.filter((id) => opened.includes(id)),\n    ...opened.filter((id) => !stack.open.includes(id)),",
          with: "    ...opened,",
        },
      ],
      steps: [modelRun("aNewModalGoesOnTopAndAnOpenOneKeepsItsPlace")],
    },
    {
      name: "a Modal that leaves goes to the front",
      why: "Modals that close together keep their place until their exit transitions have run.",
      edits: [
        {
          file: kernel,
          replace: "depth: depthOf(stack, id) }))",
          with: "depth: 0 }))",
        },
      ],
      steps: [modelRun("aModalLeavesFromTheDepthItHad")],
    },
    {
      name: "the bottom Modal of a stack counts as uncovered",
      why: "Only the top Modal of a stack is uncovered, and the Modals under it all are cards.",
      edits: [
        {
          file: kernel,
          replace: "  return depthOf(stack, id) > 0;",
          with: "  return depthOf(stack, id) > 0 && stack.open[0] !== id;",
        },
      ],
      steps: [modelRun("anOpenModalIsCoveredByThoseOverIt")],
    },
    {
      name: "the top Modal draws the overlay",
      why: "One overlay stays behind the whole stack, so it is the one of the lowest open Modal.",
      edits: [
        {
          file: kernel,
          replace: "  return stack.lastOpen[0];",
          with: "  return stack.lastOpen[stack.lastOpen.length - 1];",
        },
      ],
      steps: [modelRun("theLowestOpenModalDims")],
    },
    {
      name: "one Modal more than maxDepth stays in sight",
      why: "Modals deeper than maxDepth are hidden.",
      edits: [
        {
          file: kernel,
          replace: "  return depthOf(stack, id) > maxDepth;",
          with: "  return depthOf(stack, id) > maxDepth + 1;",
        },
      ],
      steps: [modelRun("anOpenModalIsCoveredByThoseOverIt")],
    },
  ],
});
