import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/close-guard/CloseGuard.tla.ts";
const kernel = "packages/core/src/close-guard-states.ts";
const guards = "packages/core/src/close-guards.ts";
const page = "packages/core/tests/close-guard-model.browser.test.tsx";
const behaviour = "packages/core/tests/close-guard.browser.test.tsx";
const replay =
  "every step of the close guard model asks the guards that createModalCloseGuard adds in turn and calls onClose exactly when the last one allows it";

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
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page, behaviour] },
  ],
  breaks: [
    {
      name: "the first guard's permission closes",
      why: "Each guard protects its own work, so one that allows the close cannot speak for the next.",
      edits: [
        {
          file: kernel,
          replace: '  return left > 0 ? "asks-the-next" : "closes";',
          with: '  return "closes";',
        },
      ],
      steps: [modelRun("onlyTheLastGuardCloses")],
    },
    {
      name: "a late answer closes",
      why: "The answer to a question that the app's own close ended must not close the layer that opened since.",
      edits: [
        {
          file: kernel,
          replace: '  if (!isForTheRequest) return "nothing";\n',
          with: "",
        },
      ],
      steps: [modelRun("aLateAnswerDoesNothing")],
    },
    {
      name: "a second request asks again while a guard waits",
      why: "Two presses of Escape must not open the question twice.",
      edits: [
        { file: guards, replace: "      if (!open || asked !== undefined) return;\n", with: "      if (!open) return;\n" },
      ],
      steps: [pageRun],
    },
    {
      name: "the app's close leaves the request",
      why: "A layer that opens again must not wait for the answer to the last question.",
      edits: [
        {
          file: guards,
          replace: "        open = false;\n        asked = undefined;\n",
          with: "        open = false;\n",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a guard that leaves the page keeps its question",
      why: "A guard whose component is gone can never answer, so the layer could not be closed any more.",
      edits: [
        {
          file: guards,
          replace: "        if (asked?.guard === guard) asked = undefined;\n",
          with: "",
        },
      ],
      steps: [pageRun],
    },
    {
      name: "a closed layer asks its guards",
      why: "A second press while the layer leaves must not run onClose again.",
      edits: [
        {
          file: guards,
          replace: "if (!open || asked !== undefined) return;",
          with: "if (asked !== undefined) return;",
        },
      ],
      steps: [pageRun],
    },
  ],
});
