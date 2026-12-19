import { skillChecks } from "#/scripts/skill-checks.ts";

const protocol = {
  tool: "e2e",
  files: ["apps/playground/tests/modal-protocol.e2e.ts"],
  seed: 1529483017,
} as const;

const failsOnTheFirstSequence = {
  run: protocol,
  expect: {
    fail: [
      {
        file: "apps/playground/tests/modal-protocol.e2e.ts",
        test: "the modal agrees with a model of open and closed",
        saying: "[[press the Open modal button,press outside the dialog]]",
      },
    ],
  },
} as const;

export default skillChecks({
  run: [protocol],
  breaks: [
    {
      name: "the modal cannot be closed by a press outside",
      why: "The modal protocol only holds when a press on the backdrop reaches the dialog behaviour, which closes it.",
      edits: [
        {
          file: "packages/core/src/modal-base.ts",
          replace: "closeOnOutsidePress: props.closeOnClickOutside,",
          with: "closeOnOutsidePress: false,",
        },
      ],
      steps: [failsOnTheFirstSequence],
    },
    {
      name: "the app is never told that the user closed the modal",
      why: "The app's own record of the modal stays opened, so the app and the dialog disagree about whether it is open.",
      edits: [
        {
          file: "packages/core/src/modal-base.ts",
          replace: "untrack(() => props.onClose)?.();",
          with: "untrack(() => props.onClose);",
        },
      ],
      steps: [failsOnTheFirstSequence],
    },
  ],
});
