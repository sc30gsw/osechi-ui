import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  overrides: [
    {
      files: ["packages/core/{spec,tests}/**"],
      rules: { "osechi/no-timed-wait": "error" },
    },
    {
      files: ["packages/core/spec/**"],
      rules: { "osechi/no-clock-wait": "error" },
    },
    {
      files: [
        "packages/core/tests/aria-attribute-values.test.tsx",
        "packages/core/tests/streaming.test.tsx",
      ],
      rules: { "osechi/no-timed-wait": "off" },
    },
  ],
};
