import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tabsListVariables } from "#/src/TabsList.variables.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const pills = '[data-variant="pills"]';
const vertical = '[data-orientation="vertical"]';
const lineAt = {
  blockStart: '[data-line="block-start"]',
  blockEnd: '[data-line="block-end"]',
  inlineStart: '[data-line="inline-start"]',
  inlineEnd: '[data-line="inline-end"]',
} as const;

const styles = stylex.create({
  root: {
    "--tabs-grow": {
      default: "0",
      "[data-grow]": "1",
    },
    backgroundColor: {
      default: "transparent",
      '[data-variant="pills"]': tokens["--osechi-color-default"],
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="outline"]': tokens["--osechi-color-muted"],
      '[data-variant="pills"]': "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: { default: 0, [lineAt.blockEnd]: tabsLengths.edge },
    borderBlockStartWidth: { default: 0, [lineAt.blockStart]: tabsLengths.edge },
    borderInlineEndWidth: { default: 0, [lineAt.inlineEnd]: tabsLengths.edge },
    borderInlineStartWidth: { default: 0, [lineAt.inlineStart]: tabsLengths.edge },
    borderRadius: {
      default: 0,
      [pills]: `calc(${tabsRadius.pill} + ${tabsLengths.pillsPadding})`,
    },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexWrap: "wrap",
    gap: { default: 0, [`${vertical}${pills}`]: tabsLengths.pillsPadding },
    justifyContent: "var(--tabs-justify, flex-start)",
    padding: { default: 0, [pills]: tabsLengths.pillsPadding },
    position: "relative",
  },
});

export type TabsListProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Every tab takes an equal share of the list. */
    grow?: boolean;
    /** How the tabs sit along the list, as `justify-content`. */
    justify?: VariableProp<typeof tabsListVariables, "tabs-justify">;
  }
>;

const defaults = defaultsOf<TabsListProps>(tabsListVariables)({});

export function TabsList(rawProps: TabsListProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.List");
  const { root } = tabs.behaviour.bind(
    createParts(tabsListVariables, styles, props, {
      variables: { "tabs-justify": "justify" },
      keep: ["children", "grow"],
      mod: () => [tabs.look(), { grow: props.grow === true }],
      carried: tabs.carried({ root: "list" }),
    }),
    {
      root: { slot: "list", own: { onKeyDown: tabs.steps.onKeyDown } },
    },
  );
  return <div {...root}>{props.children}</div>;
}

TabsList.extend = extend<TabsListProps>;
TabsList.withProps = withProps(TabsList);
