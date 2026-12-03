import { skillChecks } from "#/scripts/skill-checks.ts";

export default skillChecks({
  run: [
    {
      tool: "vitest",
      files: ["apps/playground/tests/modal-protocol.test.ts"],
      seed: -2145203684,
    },
  ],
  breaks: [
    {
      name: "the modal cannot be closed by a press outside",
      why: "The modal protocol only holds when a press outside reaches the dialog's closedby behavior or the fallback.",
      edits: [
        {
          file: "packages/core/src/Modal.tsx",
          replace: '      closedby="any"\n',
          with: "",
        },
      ],
      steps: [
        {
          run: {
            tool: "vitest",
            files: ["apps/playground/tests/modal-protocol.test.ts"],
            seed: -2145203684,
          },
          expect: {
            fail: [
              {
                file: "apps/playground/tests/modal-protocol.test.ts",
                saying: "[[press the Open modal button,press outside the dialog]]",
              },
            ],
          },
        },
      ],
    },
  ],
});
