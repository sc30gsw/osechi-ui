import type { CompiledPart } from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

const styles = stylex.create({
  root: {},
  input: {},
  dropdownContent: {
    boxSizing: "border-box",
    margin: "-0.25rem",
    marginInlineStart: { default: "-0.25rem", ":is([data-with-presets])": "-0.75rem" },
    maxHeight: `calc(var(--dates-dropdown-room, 100dvh) - 2 * ${tokens["--osechi-spacing-md"]} + 0.375rem)`,
    maxWidth: `calc(100dvw - 0.625rem - 2 * ${tokens["--osechi-spacing-md"]})`,
    overflow: "auto",
    padding: "0.25rem",
  },
  submitButton: { marginTop: tokens["--osechi-spacing-md"] },
});

export const dropdownStyles: {
  readonly [Part in "root" | "input" | "dropdownContent" | "submitButton"]: CompiledPart;
} = styles;
