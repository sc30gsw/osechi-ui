import * as stylex from "@stylexjs/stylex";
import type { OsechiColor } from "#/src/colors.ts";
import { defaultMarkColor, markColorIn, markText } from "#/src/mark-colors.ts";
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
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--mark-bg":
      "var(--osechic-in-dark, var(--mark-bg-light)) var(--osechic-in-light, var(--mark-bg-dark))",
    backgroundColor: "var(--mark-bg)",
    borderRadius: tokens["--osechi-radius-sm"],
    color: "var(--mark-text)",
    marginInline: "-0.15em",
    paddingInline: "0.15em",
  },
});

export type MarkProps = ElementProps<
  "mark",
  typeof styles,
  {
    /** The colour behind the text: a palette, a palette's shade or any CSS colour, `yellow` unless given. A palette gives its shade 2 in the light scheme and a thin layer of its shade 6 in the dark, but `monochrome`, or a colour that points at it, gives its solid colour. The text is black or white, by how light the colour is against the theme's `luminanceThreshold`. A translucent colour, such as a palette's, counts as lying on the library's default page background, not on what is behind it. */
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
      "mark-text": () => markText,
    },
  });
  return <mark {...root} />;
}

Mark.classes = { root: stableClass("Mark", "root") };
Mark.extend = extend<MarkProps>;
Mark.withProps = withProps(Mark);
