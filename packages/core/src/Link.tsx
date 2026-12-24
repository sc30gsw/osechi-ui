import type { JSX, ValidComponent } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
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

const styles = stylex.create({
  root: {},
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
  return (
    <Text
      {...root}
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
