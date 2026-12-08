import * as stylex from "@stylexjs/stylex";
import { createParts, type ElementProps } from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-body"],
    borderColor: {
      default: tokens["--osechi-color-border"],
      ":focus-visible": primaryColors["6"],
      ":user-invalid": tokens["--osechi-color-error"],
    },
    borderRadius: tokens["--osechi-radius-md"],
    borderStyle: "solid",
    borderWidth: "1px",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: "text",
      ":disabled": "not-allowed",
    },
    fontFamily: "inherit",
    fontSize: "0.875rem",
    height: tokens["--osechi-control-height-md"],
    opacity: {
      default: 1,
      ":disabled": 0.6,
    },
    paddingInline: "0.75rem",
  },
});

export type TextInputProps = ElementProps<"input", typeof styles, { children?: never }>;

export function TextInput(props: TextInputProps) {
  const { root } = createParts("TextInput", styles, props, {
    keep: ["children"],
    own: { type: "text" },
  });
  return <input {...root} />;
}
