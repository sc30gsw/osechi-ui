import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.modalsManager;
const kernel = "packages/modals/src/internal-order.ts";
const provider = "packages/modals/src/modals-provider.tsx";
const differential = "tests/formal-modals-manager-differential.test.ts";
const page = "packages/modals/tests/modals-provider.browser.test.tsx";
const replay =
  "the modals manager model takes, from each state it reaches, the open modals, the one shown and the handlers called that the kernel in packages/modals/src/internal-order.ts gives for an open, a close, a close of all, and a handler that ends or throws";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a close of all calls the handlers from the bottom up",
      why: "closeAll calls each onClose from the top modal down.",
      edits: [
        { file: kernel, replace: "    ? state.modals.toReversed()", with: "    ? state.modals" },
      ],
      steps: [kernelRun],
    },
    {
      name: "a close asked by a handler calls handlers",
      why: "A handler that closes modals starts no other handler, so onClose that calls closeAll never loops.",
      edits: [
        {
          file: kernel,
          replace: "  if (state.running !== undefined) return { state: without(state, close), calls: [] };",
          with: "  if (state.running !== undefined) return { state: without(state, close), calls: closedBy(state, close) };",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "a handler that throws closes its modal",
      why: "A modal whose onClose throws stays open, and the next close calls it again.",
      edits: [
        {
          file: provider,
          replace: "publishAfterTick(finished ? finishClose(current) : abandonClose(current));",
          with: "publishAfterTick(finished ? finishClose(current) : finishClose(current));",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [page] },
          expect: {
            fail: [
              {
                file: page,
                test: "leaves the modals open when an onClose throws, and closes them at the next close",
              },
            ],
          },
        },
      ],
    },
    {
      name: "the model empties what it shows with the last close",
      why: "The model's rule that the last modal stays shown must fail when the close clears it.",
      edits: [
        {
          file: model,
          replace: "ShownAfter(list) == IF list = <<>> THEN shown ELSE Top(list)",
          with: "ShownAfter(list) == IF list = <<>> THEN Null ELSE Top(list)",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [{ file: model, saying: "Action property theLastModalStaysShown is violated" }],
          },
        },
        kernelRun,
      ],
    },
  ],
});
