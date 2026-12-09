import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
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
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: 0,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    paddingInline: "0.75rem",
    pointerEvents: {
      default: null,
      ":disabled": "none",
    },
  },
});

export type TextInputProps = ElementProps<"input", typeof styles, { children?: never }>;

const defaults = defaultsOf<TextInputProps>("TextInput")({});

export function TextInput(rawProps: TextInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("TextInput", styles, props, {
    keep: ["children"],
    own: { type: "text" },
  });
  return <input {...root} />;
}

TextInput.extend = extend<TextInputProps>;
TextInput.withProps = withProps(TextInput);
