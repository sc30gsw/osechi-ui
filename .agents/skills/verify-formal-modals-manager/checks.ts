import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/modals-manager/ModalsManager.tla.ts";
const kernel = "packages/modals/src/internal-order.ts";
const provider = "packages/modals/src/modals-provider.tsx";
const page = "packages/modals/tests/modals-provider.browser.test.tsx";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a close of all calls the handlers from the bottom up",
      why: "closeAll calls each onClose from the top modal down.",
      edits: [
        { file: kernel, replace: "    ? state.modals.toReversed()", with: "    ? state.modals" },
      ],
      steps: [modelRun("aCloseCallsWhatItNamesFromTheTop")],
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
      steps: [modelRun("onlyOpenModalsAreCalled")],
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
  ],
});
