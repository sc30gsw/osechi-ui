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

const styles = stylex.create({
  root: {},
});

export type BoxProps<T extends ValidComponent = "div"> = PolymorphicProps<T, typeof styles>;

const defaults = defaultsOf<BoxProps>("Box")({ component: "div" });

export function Box<T extends ValidComponent = "div">(props: BoxProps<T>): JSX.Element;
export function Box(props: BoxProps): JSX.Element;
export function Box<T extends ValidComponent = "div">(rawProps: BoxProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("Box", styles, props, { handsOnStylesApi: true });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

Box.extend = extend<BoxProps>;
const generic: <T extends ValidComponent = "div">(props: BoxProps<T>) => JSX.Element = Box;
Box.withProps = withProps(generic);
