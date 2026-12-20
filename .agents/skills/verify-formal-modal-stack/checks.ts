import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.modalStack;
const kernel = "packages/core/src/modal-stack.ts";
const differential = "tests/formal-differential.test.ts";
const page = "apps/playground/tests/modal-stack.model.e2e.ts";
const provider = "packages/core/src/modal-stack-provider.tsx";
const replay =
  "the modal stack model takes, from each state it reaches, the stack and the covered set that the kernel in packages/core/src/modal-stack.ts gives for an open, a close, an Escape and a close of all";

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model has an Escape close the bottom Modal",
      why: "The model's rule that one Escape closes the top Modal alone must fail when Escape closes another.",
      edits: [
        {
          file: model,
          replace: "Escape == stack # <<>> /\\ Become(ClosedBy(stack, Top(stack)))",
          with: "Escape == stack # <<>> /\\ Become(ClosedBy(stack, stack[1]))",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property oneEscapeClosesTheTopOnly is violated" }],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model moves a Modal that is open again to the top",
      why: "The model's rule that an open Modal keeps its place must fail when a second open reorders the stack.",
      edits: [
        {
          file: model,
          replace: "OpenedBy(list, modal) == IF modal \\in Stacked(list) THEN list ELSE Append(list, modal)",
          with: "OpenedBy(list, modal) == Append(SelectSeq(list, LAMBDA each : each # modal), modal)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property anOpenModalKeepsItsPlace is violated" }],
          },
        },
      ],
    },
    {
      name: "the model covers every Modal of the stack",
      why: "The model's rule that the top Modal is the one uncovered Modal must fail when the top is covered too.",
      edits: [
        {
          file: model,
          replace: "CoveredIn(list) == IF list = <<>> THEN {} ELSE Stacked(list) \\ {Top(list)}",
          with: "CoveredIn(list) == Stacked(list)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Invariant onlyTheTopIsUncovered is violated" }],
          },
        },
      ],
    },
  ],
});
