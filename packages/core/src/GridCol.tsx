import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useGrid } from "#/src/grid-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { gridColVariables } from "#/src/GridCol.variables.ts";
import { variableProperty } from "#/src/style-prop-table.ts";
import { eachValue, type StyleProp, type VariableProp, withBase } from "#/src/style-props.ts";

const styles = stylex.create({
  root: {
    "--col-align-self": "initial",
    "--col-flex-basis": "initial",
    "--col-flex-grow": "0",
    "--col-max-width": "initial",
    "--col-offset": "0rem",
    "--col-order": "initial",
    "--col-width": "initial",
    alignSelf: "var(--col-align-self)",
    boxSizing: "border-box",
    flexBasis: "var(--col-flex-basis)",
    flexGrow: "var(--col-flex-grow)",
    flexShrink: 0,
    marginInlineStart: "var(--col-offset)",
    maxWidth: "var(--col-max-width)",
    order: "var(--col-order)",
    width: "var(--col-width)",
  },
});

type Span = number | "auto" | "content";

export type GridColProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Without a span, or below the first breakpoint of one that names no `base`, the column takes every column of its `Grid`. `auto` takes the space the others leave, and `content` its content's width; under a `Grid` with `grow`, every column grows to fill the row. */
    span?: StyleProp<Span>;
    order?: VariableProp<typeof gridColVariables, "col-order", number>;
    offset?: StyleProp<number>;
    align?: VariableProp<
      typeof gridColVariables,
      "col-align-self",
      JSX.CSSProperties["align-self"]
    >;
  }
>;

const defaults = defaultsOf<GridColProps>(gridColVariables)({});

export function GridCol(rawProps: GridColProps) {
  const props = withDefaults(defaults, rawProps);
  const grid = useGrid("GridCol");
  const gap = `var(${variableProperty("grid-column-gap")})`;
  const span = (given: GridColProps) => withBase<Span>(given.span, grid.columns());
  const basis = (given: Span) => {
    if (given === "content") return "auto";
    if (given === "auto") return "0rem";
    if (!given) return undefined;
    if (given === grid.columns()) return "100%";
    return `calc((100% + ${gap}) * ${given} / ${grid.columns()} - ${gap})`;
  };
  const { root } = createParts(gridColVariables, styles, props, {
    variables: {
      "col-align-self": "align",
      "col-flex-basis": (given) => eachValue<Span>(span(given), basis),
      "col-flex-grow": (given) =>
        eachValue<Span>(span(given), (each) => {
          if (!each) return undefined;
          return each === "auto" || grid.grow() ? "1" : "0";
        }),
      "col-max-width": (given) =>
        eachValue<Span>(span(given), (each) => {
          if (each === "auto" || grid.grow()) return "100%";
          return each === "content" ? "unset" : basis(each);
        }),
      "col-offset": (given) =>
        eachValue<number>(given.offset, (each) =>
          each === 0 ? "0" : `calc((100% + ${gap}) * ${each} / ${grid.columns()})`,
        ),
      "col-order": "order",
      "col-width": (given) =>
        eachValue<Span>(span(given), (each) => (each === "content" ? "auto" : undefined)),
    },
    queries: grid.queries,
    carried: grid.col,
    keep: ["offset", "span"],
  });
  return <div {...root} />;
}

GridCol.extend = extend<GridColProps>;
GridCol.withProps = withProps(GridCol);
