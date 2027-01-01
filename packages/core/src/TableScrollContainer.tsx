import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { ScrollAreaProps } from "#/src/ScrollArea.tsx";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { TableScroller } from "#/src/table-scroller.tsx";
import { tableScrollContainerVariables } from "#/src/TableScrollContainer.variables.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--table-max-height": "none",
    "--table-overflow": "initial",
    boxSizing: "border-box",
    overflowX: "var(--table-overflow, hidden)",
  },
  inner: {
    boxSizing: "border-box",
    maxHeight: "var(--table-max-height)",
    minWidth: "var(--table-min-width)",
  },
});

export type TableScrollContainerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The width below which the table scrolls sideways instead of getting narrower: a number of pixels or any CSS length. */
    minWidth: VariableProp<typeof tableScrollContainerVariables, "table-min-width">;
    /** The height above which the table scrolls down: a number of pixels or any CSS length. */
    maxHeight?: VariableProp<typeof tableScrollContainerVariables, "table-max-height">;
    /** `scrollarea` scrolls the table in a ScrollArea, and `native` with the scrollbars of the browser. Switching it replaces the element. Not every browser scrolls `native` with the keyboard unless it takes focus: give it `tabindex={0}` when nothing in the table does. */
    type?: "scrollarea" | "native";
    /** The props of the ScrollArea that `scrollarea` renders. */
    scrollAreaProps?: ScrollAreaProps;
  }
>;

const defaults = defaultsOf<TableScrollContainerProps>(tableScrollContainerVariables)({
  type: "scrollarea",
});

const rootVariables = rootVariablesOf(tableScrollContainerVariables, defaults, {
  variables: {
    "table-max-height": "maxHeight",
    "table-min-width": "minWidth",
    "table-overflow": ({ type }) => (type === "native" ? "auto" : undefined),
  },
});

export function TableScrollContainer(rawProps: TableScrollContainerProps) {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(tableScrollContainerVariables, styles, props, {
    keep: ["children", "scrollAreaProps", "type"],
    drawnByComponents: ["root"],
    ...rootVariables,
  });
  return (
    <TableScroller
      native={props.type === "native"}
      limitsHeight={props.maxHeight !== undefined}
      scrollAreaProps={props.scrollAreaProps}
      unstyled={props.unstyled}
      root={root}
      styleProps={props}
    >
      <div {...part("inner")}>{props.children}</div>
    </TableScroller>
  );
}

TableScrollContainer.classes = {
  root: stableClass("TableScrollContainer", "root"),
  inner: stableClass("TableScrollContainer", "inner"),
};
TableScrollContainer.varsResolver = varsResolverOf(
  tableScrollContainerVariables,
  defaults,
  rootVariables,
);
TableScrollContainer.extend = extend<TableScrollContainerProps>;
TableScrollContainer.withProps = withProps(TableScrollContainer);
