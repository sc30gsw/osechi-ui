import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tabsListVariables } from "#/src/TabsList.variables.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const pillsPadding = "0.25rem";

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
    borderBlockEndColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="pills"]': "transparent",
    },
    borderBlockEndStyle: {
      default: "none",
      '[data-variant="default"]': {
        default: "solid",
        '[data-orientation="vertical"]': "none",
        "[data-inverted]": "none",
      },
      '[data-variant="outline"]': {
        default: "solid",
        '[data-orientation="vertical"]': "none",
        "[data-inverted]": "none",
      },
    },
    borderBlockEndWidth: "1px",
    borderBlockStartColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="pills"]': "transparent",
    },
    borderBlockStartStyle: {
      default: "none",
      "[data-inverted]": {
        default: "none",
        '[data-variant="default"]': "solid",
        '[data-variant="outline"]': "solid",
      },
    },
    borderBlockStartWidth: "1px",
    borderInlineEndColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="pills"]': "transparent",
    },
    borderInlineEndStyle: {
      default: "none",
      '[data-orientation="vertical"]': {
        default: "none",
        '[data-variant="default"]': {
          default: "none",
          '[data-placement="right"]': "solid",
        },
        '[data-variant="outline"]': {
          default: "solid",
          '[data-placement="right"]': "none",
        },
      },
    },
    borderInlineEndWidth: "1px",
    borderInlineStartColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="pills"]': "transparent",
    },
    borderInlineStartStyle: {
      default: "none",
      '[data-orientation="vertical"]': {
        default: "none",
        '[data-variant="default"]': {
          default: "solid",
          '[data-placement="right"]': "none",
        },
        '[data-variant="outline"]': {
          default: "none",
          '[data-placement="right"]': "solid",
        },
      },
    },
    borderInlineStartWidth: "1px",
    borderRadius: {
      default: 0,
      '[data-variant="pills"]': `calc(var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]})) + ${pillsPadding})`,
    },
    display: "flex",
    flexDirection: {
      default: "row",
      '[data-orientation="vertical"]': "column",
    },
    flexWrap: "wrap",
    gap: {
      default: 0,
      '[data-orientation="vertical"]': {
        default: 0,
        '[data-variant="pills"]': pillsPadding,
      },
    },
    justifyContent: "var(--tabs-justify, flex-start)",
    padding: {
      default: 0,
      '[data-variant="pills"]': pillsPadding,
    },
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
