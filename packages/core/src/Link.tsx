import type { JSX, ValidComponent } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { pressedByAgent } from "#/src/pressed-by-agent.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { Text, type TextProps } from "#/src/Text.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const always = '[data-underline="always"]:not([data-variant="gradient"])';
const onHover = '[data-underline="hover"]:not([data-variant="gradient"])';
const offHover = '[data-underline="not-hover"]:not([data-variant="gradient"])';
const mouse = "@media (hover: hover)";
const touch = "@media (hover: none)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: tokens["--osechi-radius-xl"],
    borderStyle: "none",
    color: `var(--link-color, ${tokens["--osechi-color-text"]})`,
    cursor: tokens["--osechi-cursor-type"],
    display: { default: null, ":not([data-line-clamp])": "inline" },
    fontWeight: { default: null, ":not([data-inherit])": tokens["--osechi-font-weight-medium"] },
    textDecorationColor: {
      default: tokens["--osechi-color-muted"],
      ":hover": { default: null, [mouse]: "currentColor" },
      ":active": "currentColor",
    },
    textDecorationLine: {
      default: null,
      [always]: "underline",
      [onHover]: {
        default: null,
        ":hover": { default: null, [mouse]: "underline" },
        ":active": { default: null, [touch]: "underline" },
      },
      [offHover]: {
        default: "underline",
        ":hover": { default: null, [mouse]: "none" },
        ":active": { default: null, [touch]: "none" },
      },
    },
    textDecorationThickness: "0.09375rem",
    textUnderlineOffset: "0.25rem",
  },
});

export type LinkProps<T extends ValidComponent = "a"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** When the link is underlined; the `gradient` variant is never underlined. */
    underline?: "always" | "hover" | "not-hover" | "never";
    size?: TextProps["size"];
    lineClamp?: TextProps["lineClamp"];
    /** Cuts the link to one line, as on `Text`, where the link is a block, such as with `display="block"`. */
    truncate?: TextProps["truncate"];
    inline?: TextProps["inline"];
    inherit?: TextProps["inherit"];
    variant?: TextProps["variant"];
    gradient?: TextProps["gradient"];
    textWrap?: TextProps["textWrap"];
  }
>;

const defaults = defaultsOf<LinkProps>("Link")({ component: "a", underline: "always" });

export function Link<T extends ValidComponent = "a">(props: LinkProps<T>): JSX.Element;
export function Link(props: LinkProps): JSX.Element;
export function Link(rawProps: LinkProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Link", styles, props, {
    keep: ["underline"],
    mod: () => ({ underline: props.underline }),
    wraps: Object.keys(Text.classes),
  });
  const pressed = pressedByAgent(root);
  return (
    <Text
      {...root}
      {...pressed}
      component={props.component}
      renderRoot={props.renderRoot}
      size={props.size}
      variant={props.variant}
    />
  );
}

Link.classes = stableClassesLike("Link", Text.classes);
Link.extend = extend<LinkProps>;
const generic: <T extends ValidComponent = "a">(props: LinkProps<T>) => JSX.Element = Link;
Link.withProps = withProps(generic);
