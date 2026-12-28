import * as stylex from "@stylexjs/stylex";
import { createUniqueId, Show } from "solid-js";
import { LibraryStyle } from "#/src/library-style.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { simpleGridVariables } from "#/src/SimpleGrid.variables.ts";
import { useTheme } from "#/src/theme-context.ts";
import { containerKeysOf, createQueryContainer } from "#/src/query-container.ts";
import {
  declaresAValue,
  type GridType,
  type GridTypeProps,
  type GridTypeVariableProp,
  type VariableProp,
} from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  container: {
    containerName: "simple-grid",
    containerType: "inline-size",
  },
  root: {
    "--sg-auto-rows": "auto",
    "--sg-cols": "1",
    "--sg-min-col-width": "initial",
    "--sg-spacing-x": tokens["--osechi-spacing-md"],
    "--sg-spacing-y": "var(--sg-spacing-x)",
    display: "grid",
    gap: "var(--sg-spacing-y) var(--sg-spacing-x)",
    gridAutoRows: "var(--sg-auto-rows)",
    gridTemplateColumns: {
      default: "repeat(var(--sg-cols), minmax(0, 1fr))",
      '[data-auto-cols="auto-fill"]': "repeat(auto-fill, minmax(var(--sg-min-col-width), 1fr))",
      '[data-auto-cols="auto-fit"]': "repeat(auto-fit, minmax(var(--sg-min-col-width), 1fr))",
    },
  },
});

type SimpleGridColumnProps<Type extends GridType> = {
  /** Ignored when `minColWidth` is given. */
  cols?: GridTypeVariableProp<Type, typeof simpleGridVariables, "sg-cols", number>;
  /** The gap between columns, and between rows unless `verticalSpacing` is given. */
  spacing?: GridTypeVariableProp<Type, typeof simpleGridVariables, "sg-spacing-x">;
  /** The gap between rows; `spacing` sets it unless given. */
  verticalSpacing?: GridTypeVariableProp<Type, typeof simpleGridVariables, "sg-spacing-y">;
};

export type SimpleGridProps = ElementProps<
  "div",
  typeof styles,
  GridTypeProps<SimpleGridColumnProps<"media">, SimpleGridColumnProps<"container">> & {
    /** When given, the grid fits as many columns as its width allows, by `autoFlow`. */
    minColWidth?: VariableProp<typeof simpleGridVariables, "sg-min-col-width">;
    /** Ignored unless `minColWidth` is given. */
    autoFlow?: "auto-fit" | "auto-fill";
    /** The height of each row, any value `grid-auto-rows` takes other than a CSS-wide keyword; `auto` unless given. */
    autoRows?: VariableProp<typeof simpleGridVariables, "sg-auto-rows">;
  }
>;

const defaults = defaultsOf<SimpleGridProps>(simpleGridVariables)({ autoFlow: "auto-fill" });

export function SimpleGrid(rawProps: SimpleGridProps) {
  const props = withDefaults(defaults, rawProps);
  const fitsColumns = () => declaresAValue(props.minColWidth);
  const theme = useTheme();
  const container = createQueryContainer(createUniqueId(), () => {
    if (props.type !== "container") return undefined;
    const keyed = new Map([
      ...containerKeysOf(props.cols, theme()),
      ...containerKeysOf(props.spacing, theme()),
      ...containerKeysOf(props.verticalSpacing, theme()),
    ]);
    return { query: "container", widths: [...keyed] };
  });
  const { root, part } = createParts(simpleGridVariables, styles, props, {
    variables: {
      "sg-auto-rows": "autoRows",
      "sg-cols": (given) => (fitsColumns() ? undefined : given.cols),
      "sg-min-col-width": "minColWidth",
      "sg-spacing-x": "spacing",
      "sg-spacing-y": "verticalSpacing",
    },
    queries: container.queries,
    report: container.report,
    keep: ["autoFlow", "cols", "type"],
    mod: () => ({ autoCols: fitsColumns() ? props.autoFlow : undefined }),
  });
  const grid = <div {...root} />;
  return (
    <Show when={container.queries()} fallback={grid}>
      <Show when={container.rules()}>
        {(rules) => <LibraryStyle of="simple-grid" css={rules()} />}
      </Show>
      <div {...part("container")}>{grid}</div>
    </Show>
  );
}

SimpleGrid.extend = extend<SimpleGridProps>;
SimpleGrid.withProps = withProps(SimpleGrid);
