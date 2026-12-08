import { skillChecks } from "#/scripts/skill-checks.ts";

export default skillChecks({
  run: [
    {
      tool: "e2e",
      files: ["apps/playground/tests/modal-protocol.e2e.ts"],
    },
  ],
  breaks: [
    {
      name: "the modal cannot be closed by a press outside",
      why: "The modal protocol only holds when a press outside reaches the dialog's closedby behavior or the fallback.",
      edits: [
        {
          file: "packages/core/src/Modal.tsx",
          replace: 'own: { "aria-labelledby": headingId, closedby: "any" },',
          with: 'own: { "aria-labelledby": headingId },',
        },
      ],
      steps: [
        {
          run: {
            tool: "e2e",
            files: ["apps/playground/tests/modal-protocol.e2e.ts"],
          },
          expect: {
            fail: [
              {
                file: "apps/playground/tests/modal-protocol.e2e.ts",
                test: "the modal agrees with a model of open and closed",
                saying: "[[press the Open modal button,press outside the dialog]]",
              },
            ],
          },
        },
      ],
    },
  ],
});
