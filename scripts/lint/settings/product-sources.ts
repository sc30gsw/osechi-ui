import type { LintSettings } from "#/scripts/lint/settings.ts";

const productSources = ["packages/*/src/**", "apps/*/src/**"];

export const settings: LintSettings = {
  overrides: [
    {
      files: productSources,
      rules: {
        "osechi/no-dir-pseudo-class": "error",
        "osechi/no-effect-writes-signal": "error",
        "osechi/no-module-scope-jsx": "error",
        "osechi/no-module-scope-reactive": "error",
        "osechi/no-module-scope-let": "error",
        "osechi/no-partial-equals": "error",
        "osechi/no-prop-seeded-state": "error",
        "osechi/no-browser-global-in-render": "error",
        "osechi/no-signal-write-in-component-body": "error",
        "osechi/no-augment-solid-js": "error",
        "osechi/no-nondeterminism-in-render": "error",
      },
    },
    {
      files: ["apps/*/src/main.tsx"],
      rules: { "osechi/no-browser-global-in-render": "off" },
    },
  ],
};
