export const packagesBuiltFirst = [
  "tests/support/git-free-environment.ts",
  "tests/support/build-packages.ts",
];

export const uiSdkStrict = "tests/support/ui-sdk-strict.ts";

export const pointerAway = "tests/support/pointer-away.ts";
export const elementsByIdentity = "tests/support/elements-by-identity.ts";
export const fullscreenRefused = "tests/support/fullscreen-refused.ts";

export const nodeTestFiles = [
  "tests/**/*.test.{ts,tsx}",
  "packages/*/tests/**/*.test.{ts,tsx}",
  "apps/*/tests/**/*.test.{ts,tsx}",
] as const;
