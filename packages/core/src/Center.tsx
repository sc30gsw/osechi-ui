import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: {
      default: "flex",
      "[data-inline]": "inline-flex",
    },
    justifyContent: "center",
  },
});

export type CenterProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  { inline?: boolean }
>;

const defaults = defaultsOf<CenterProps>("Center")({ component: "div" });

export function Center<T extends ValidComponent = "div">(props: CenterProps<T>): JSX.Element;
export function Center(props: CenterProps): JSX.Element;
export function Center<T extends ValidComponent = "div">(rawProps: CenterProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Center", styles, props, {
    keep: ["inline"],
    mod: () => ({ inline: props.inline ? "true" : undefined }),
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

Center.classes = { root: stableClass("Center", "root") };
Center.extend = extend<CenterProps>;
const generic: <T extends ValidComponent = "div">(props: CenterProps<T>) => JSX.Element = Center;
Center.withProps = withProps(generic);
