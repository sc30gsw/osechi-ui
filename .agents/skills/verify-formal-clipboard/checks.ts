import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/clipboard/Clipboard.tla.ts";
const kernel = "packages/primitives/src/internal-clipboard-decisions.ts";
const primitive = "packages/primitives/src/create-clipboard.ts";
const page = "packages/primitives/tests/create-clipboard.browser.test.ts";
const pageReplay =
  "every step the clipboard model takes shows in copied and error what the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page], testNamePattern: "model takes", seed: 1049353790 },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("aResetCountsNoCopyThatWasAskedFor"), pageRun],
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
      name: "a copy that is not the latest shows its result",
      why: "A result that arrives late must not replace what the latest copy shows.",
      edits: [
        {
          file: kernel,
          replace: "  if (event.copy !== state.latest) return state;",
          with: "  if (event.copy > state.latest) return state;",
        },
      ],
      steps: [modelRun("whatShowsIsACopyThatSettled")],
    },
  ],
});
