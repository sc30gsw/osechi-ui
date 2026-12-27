import type { LintSettings } from "#/scripts/lint/settings.ts";
import { waitingForTouch } from "#/scripts/lint/waiting-for-touch.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["packages/*/src/**"],
      rules: {
        "osechi/no-hover-without-mouse": "error",
        "osechi/no-tap-highlight": "error",
      },
    },
    {
      files: waitingForTouch,
      rules: {
        "osechi/no-hover-without-mouse": "off",
        "osechi/no-tap-highlight": "off",
      },
    },
  ],
};
