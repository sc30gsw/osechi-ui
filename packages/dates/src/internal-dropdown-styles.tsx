import type { CompiledPart } from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  root: {},
  input: {},
  dropdownContent: {
    boxSizing: "border-box",
    margin: "-4px",
    marginInlineStart: { default: "-4px", ":is([data-with-presets])": "-12px" },
    maxHeight: `calc(var(--dates-dropdown-room, 100dvh) - 2 * ${tokens["--osechi-spacing-md"]} + 6px)`,
    overflow: "auto",
    padding: "4px",
  },
  submitButton: { marginTop: tokens["--osechi-spacing-md"] },
});

export const dropdownStyles: {
  readonly [Part in "root" | "input" | "dropdownContent" | "submitButton"]: CompiledPart;
} = styles;
