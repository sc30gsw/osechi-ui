import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createUniqueId, Show } from "solid-js";
import { GridCol } from "#/src/GridCol.tsx";
import { GridContext } from "#/src/grid-context.ts";
import { LibraryStyle } from "#/src/library-style.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { QueryWidth } from "#/src/query-width.ts";
import { useTheme } from "#/src/theme-context.ts";
import { gridColVariables } from "#/src/GridCol.variables.ts";
import { gridVariables } from "#/src/Grid.variables.ts";
import type { Breakpoint } from "#/src/style-prop-table.ts";
import { containerBreakpointsOf, createQueryContainer } from "#/src/query-container.ts";
import { type GapProps, type GridTypeProps, type VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  container: {
    containerName: "osechi-grid",
    containerType: "inline-size",
  },
  root: {
    "--grid-align": "stretch",
    "--grid-column-gap": "var(--grid-gap)",
    "--grid-gap": tokens["--osechi-spacing-md"],
    "--grid-justify": "flex-start",
    "--grid-overflow": "visible",
    "--grid-row-gap": "var(--grid-gap)",
    boxSizing: "border-box",
    overflow: "var(--grid-overflow)",
  },
  inner: {
    alignItems: "var(--grid-align)",
    columnGap: "var(--grid-column-gap)",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "var(--grid-justify)",
    rowGap: "var(--grid-row-gap)",
  },
});

export type GridProps = ElementProps<
  "div",
  typeof styles,
  GridTypeProps<
    { breakpoints?: never },
    { breakpoints?: { readonly [Name in Breakpoint]?: QueryWidth } }
  > &
    GapProps<typeof gridVariables, "grid-gap", "grid-row-gap", "grid-column-gap"> & {
      grow?: boolean;
      justify?: VariableProp<
        typeof gridVariables,
        "grid-justify",
        JSX.CSSProperties["justify-content"]
      >;
      align?: VariableProp<typeof gridVariables, "grid-align", JSX.CSSProperties["align-items"]>;
      /** `span` and `offset` count in these columns. */
      columns?: number;
      overflow?: VariableProp<typeof gridVariables, "grid-overflow", JSX.CSSProperties["overflow"]>;
    },
  "col"
>;

const defaults = defaultsOf<GridProps>(gridVariables)({ columns: 12, grow: false });

const rootVariables = rootVariablesOf(gridVariables, defaults, {
  variables: {
    "grid-align": "align",
    "grid-column-gap": "columnGap",
    "grid-gap": "gap",
    "grid-justify": "justify",
    "grid-overflow": "overflow",
    "grid-row-gap": "rowGap",
  },
});

export function Grid(rawProps: GridProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const container = createQueryContainer(
    createUniqueId(),
    () => {
      if (props.type !== "container") return undefined;
      const given = Object.entries(props.breakpoints ?? {}).filter(
        ([, width]) => width !== undefined,
      );
      return {
        query: "container",
        widths: [...new Map<string, string>([...containerBreakpointsOf(theme()), ...given])],
      };
    },
    gridColVariables,
  );
  const { root, part } = createParts(gridVariables, styles, props, {
    ...rootVariables,
    queries: container.queries,
    report: container.report,
    keep: ["breakpoints", "children", "columns", "grow", "type"],
  });
  const context = {
    columns: () => props.columns,
    grow: () => props.grow,
    queries: container.queries,
    col: { component: "Grid", from: props, parts: { root: "col" }, theme, passesUnstyled: true },
  };
  const grid = (
    <div {...root}>
      <GridContext value={context}>
        <div {...part("inner")}>{props.children}</div>
      </GridContext>
    </div>
  );
  return (
    <Show when={container.queries()?.widths.length} fallback={grid}>
      <Show when={container.rules()}>{(rules) => <LibraryStyle of="grid" css={rules()} />}</Show>
      <div {...part("container")}>{grid}</div>
    </Show>
  );
}

Grid.Col = GridCol;

Grid.varsResolver = varsResolverOf(gridVariables, defaults, rootVariables);
Grid.extend = extend<GridProps>;
Grid.withProps = withProps(Grid);
