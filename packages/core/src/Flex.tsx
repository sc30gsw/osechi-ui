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
import { balancedRowsLook, type FlexWrap, writtenWrap } from "#/src/flex-wrap.ts";
import { flexVariables } from "#/src/Flex.variables.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import type { GapProps, VariableProp } from "#/src/style-props.ts";

const own = stylex.create({
  root: {
    display: "flex",
  },
});

const styles = withSharedLook(balancedRowsLook, own);

export type FlexProps<T extends ValidComponent = "div"> = PolymorphicProps<
  T,
  typeof styles,
  GapProps<typeof flexVariables, "flex-gap", "flex-row-gap", "flex-column-gap"> & {
    align?: VariableProp<typeof flexVariables, "flex-align", JSX.CSSProperties["align-items"]>;
    justify?: VariableProp<
      typeof flexVariables,
      "flex-justify",
      JSX.CSSProperties["justify-content"]
    >;
    /** The `flex-wrap` of the root. `balance` wraps, and evens out how full the rows are where the browser can; elsewhere it wraps as `wrap` does. */
    wrap?: VariableProp<typeof flexVariables, "flex-wrap", FlexWrap>;
    direction?: VariableProp<
      typeof flexVariables,
      "flex-direction",
      JSX.CSSProperties["flex-direction"]
    >;
  }
>;

const defaults = defaultsOf<FlexProps>(flexVariables)({ component: "div" });

export function Flex<T extends ValidComponent = "div">(props: FlexProps<T>): JSX.Element;
export function Flex(props: FlexProps): JSX.Element;
export function Flex<T extends ValidComponent = "div">(rawProps: FlexProps<T>) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(flexVariables, styles, props, {
    keep: ["wrap"],
    variables: {
      "flex-align": "align",
      "flex-column-gap": "columnGap",
      "flex-direction": "direction",
      "flex-gap": "gap",
      "flex-justify": "justify",
      "flex-row-gap": "rowGap",
      "flex-wrap": (given) => writtenWrap(given.wrap),
    },
  });
  const Root = dynamic(() => props.renderRoot ?? props.component);
  return <Root {...root} />;
}

Flex.extend = extend<FlexProps>;
const generic: <T extends ValidComponent = "div">(props: FlexProps<T>) => JSX.Element = Flex;
Flex.withProps = withProps(generic);
