import type { LintSettings } from "#/scripts/lint/settings.ts";

export const settings: LintSettings = {
  rules: {
    "vite-plus/prefer-vite-plus-imports": "error",
    eqeqeq: "error",
    "no-var": "error",
    "prefer-const": "error",
    "no-else-return": "error",
    "func-style": ["error", "declaration", { allowArrowFunctions: true }],
    "typescript/consistent-type-imports": "error",
    "typescript/no-explicit-any": "error",
    "typescript/no-non-null-assertion": "error",
    "unicorn/no-array-for-each": "error",
  },
};
