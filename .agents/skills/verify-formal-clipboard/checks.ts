import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.clipboard;
const kernel = "packages/primitives/src/internal-clipboard-decisions.ts";
const primitive = "packages/primitives/src/create-clipboard.ts";
const differential = "tests/formal-clipboard-differential.test.ts";
const page = "packages/primitives/tests/create-clipboard.browser.test.ts";
const replay =
  "the clipboard model takes, from each state it reaches, the steps that copyAfter in packages/primitives/src/internal-clipboard-decisions.ts gives for a copy, its result, the timeout and a reset";
const pageReplay =
  "every step the clipboard model takes shows in copied and error what the model says";

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 1049353790 },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 1049353790 },
  ],
  breaks: [
    {
      name: "a reset leaves the copy on its way",
      why: "A copy asked for before the reset must not show once it lands.",
      edits: [
        {
          file: kernel,
          replace:
            '  if (event.kind === "reset") return { latest: state.latest + 1, outcome: { kind: "none" } };',
          with: '  if (event.kind === "reset") return { latest: state.latest, outcome: { kind: "none" } };',
        },
      ],
      steps: [kernelRun, pageRun],
    },
    {
      name: "a refused copy names the copy asked for before it",
      why: "The page must drop the error of an older copy, so each result carries its own copy.",
      edits: [
        {
          file: primitive,
          replace: 'take({ kind: "refused", copy: latest, error })',
          with: 'take({ kind: "refused", copy: held.state.latest, error })',
        },
      ],
      steps: [pageRun],
    },
    {
      name: "the model shows the result of an older copy",
      why: "The model's rule that only the latest copy counts must fail when any result shows.",
      edits: [
        {
          file: model,
          replace: "  /\\ outcome' = IF c = latest THEN result ELSE outcome",
          with: "  /\\ outcome' = result",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: { fail: [{ file: model, saying: "is violated" }] },
        },
        kernelRun,
      ],
    },
  ],
});
