import { type NestedScheme, nestedScheme } from "#/packages/core/src/color-scheme-states.ts";

let inside!: boolean;
let hasRoot!: boolean;
let givenScheme!: boolean;
let decision: "none" | NestedScheme = "none";
let decided = false;

export const decide = () => {
  if (decided) return;
  decided = true;
  decision = nestedScheme(inside, hasRoot, givenScheme);
};

export const aRootOrNoOuterProviderOwnsTheScheme = () =>
  !decided || (inside && !hasRoot) || decision === "own";

export const schemePropsWithoutARootThrow = () =>
  !decided || !inside || hasRoot || !givenScheme || decision === "throw";

export const aNestedProviderWithNoSchemePropsPassesTheOuterOn = () =>
  !decided || !inside || hasRoot || givenScheme || decision === "pass";
