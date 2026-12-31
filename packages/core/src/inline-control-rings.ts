import * as stylex from "@stylexjs/stylex";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inlineControlLengths } from "#/src/inline-control.stylex.ts";

export const inlineControlRings = stylex.create({
  always: {
    outlineWidth: {
      default: "0px",
      ":focus": focusRing.width,
      "[data-with-error-styles]:user-invalid": {
        default: inlineControlLengths.border,
        ":focus": focusRing.width,
      },
      "[data-with-error-styles][data-error]": {
        default: inlineControlLengths.border,
        ":focus": focusRing.width,
      },
    },
  },
  never: {
    outlineWidth: {
      default: "0px",
      "[data-with-error-styles]:user-invalid": inlineControlLengths.border,
      "[data-with-error-styles][data-error]": inlineControlLengths.border,
    },
  },
});
