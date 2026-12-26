import * as stylex from "@stylexjs/stylex";
import type { OsechiColor } from "#/src/colors.ts";
import { defaultMarkColor, markBackground, markColorIn, markText } from "#/src/mark-colors.ts";
import { markVariables } from "#/src/Mark.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    backgroundColor: "var(--mark-bg)",
    color: "var(--mark-text)",
  },
});

export type MarkProps = ElementProps<
  "mark",
  typeof styles,
  {
    /** The colour behind the text: a palette, which gives its shade 2 in the light scheme and its shade 5 in the dark, a palette's shade or any CSS colour. The text is black or white, whichever reads better on it. */
    color?: OsechiColor;
  }
>;

const defaults = defaultsOf<MarkProps>(markVariables)({ color: defaultMarkColor });

export function Mark(rawProps: MarkProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const { root } = createParts(markVariables, styles, props, {
    keep: ["color"],
    variables: {
      "mark-bg-light": () => markColorIn("light", props.color, theme()),
      "mark-bg-dark": () => markColorIn("dark", props.color, theme()),
      "mark-bg": () => markBackground,
      "mark-text": () => markText,
    },
  });
  return <mark {...root} />;
}

Mark.classes = { root: stableClass("Mark", "root") };
Mark.extend = extend<MarkProps>;
Mark.withProps = withProps(Mark);
