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
      why: "Of the stack's open Modals only the top one draws its overlay, which Modal.Stack decides with isCovered.",
      edits: [
        {
          file: provider,
          replace: "        isCovered: (id) => isCovered(stack(), id),",
          with: "        isCovered: () => false,",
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
      name: "an open of a Modal already in the stack moves it to the top",
      why: "A Modal that is already open keeps its place when the app opens it again, so a second open never reorders the stack.",
      edits: [
        {
          file: kernel,
          replace: "  return stack.includes(change.opens) ? stack : [...stack, change.opens];",
          with: "  return [...stack.filter((each) => each !== change.opens), change.opens];",
        },
      ],
      steps: [modelRun("aNewModalGoesOnTopAndAnOpenOneKeepsItsPlace")],
    },
    {
      name: "a close of a Modal in the middle closes the Modals above it",
      why: "A close takes out the one Modal it names, so the Modals above it stay open.",
      edits: [
        {
          file: kernel,
          replace: "    return stack.includes(change.closes) ? stack.filter((each) => each !== change.closes) : stack;",
          with: "    return stack.includes(change.closes) ? stack.slice(0, stack.indexOf(change.closes)) : stack;",
        },
      ],
      steps: [modelRun("aCloseLeavesTheOthersInTheirOrder")],
    },
    {
      name: "the bottom Modal of a stack counts as uncovered",
      why: "Only the top Modal of a stack is uncovered, so the Modals under it all draw their overlay as alone.",
      edits: [
        {
          file: kernel,
          replace: "  return stack.includes(id) && topOf(stack) !== id;",
          with: "  return stack.includes(id) && stack[0] !== id;",
        },
      ],
      steps: [modelRun("onlyTheTopIsUncovered")],
    },
  ],
});
