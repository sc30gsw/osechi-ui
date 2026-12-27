import * as stylex from "@stylexjs/stylex";
import { createSignal, onSettled, Show, untrack } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createMarkUnstyled, TabsListMark } from "#/src/TabsIndicator.tsx";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tabsListVariables } from "#/src/TabsList.variables.ts";
import {
  memberLook,
  type TabsLineSelectors,
  type TabsVariant,
  type TabsVariantSelectors,
  useTabs,
} from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const vertical = '[data-orientation="vertical"]';
const variant = {
  default: '[data-variant="default"]',
  outline: '[data-variant="outline"]',
  pills: '[data-variant="pills"]',
} as const satisfies TabsVariantSelectors;
const lineAt = {
  "block-start": '[data-line="block-start"]',
  "block-end": '[data-line="block-end"]',
  "inline-start": '[data-line="inline-start"]',
  "inline-end": '[data-line="inline-end"]',
} as const satisfies TabsLineSelectors;

const styles = stylex.create({
  root: {
    "--tabs-basis": {
      default: "auto",
      "[data-grow]": { default: "0%", [vertical]: "auto" },
    },
    "--tabs-grow": {
      default: "0",
      "[data-grow]": "1",
    },
    backgroundColor: {
      default: "transparent",
      [variant.pills]: tokens["--osechi-color-fill"],
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      [variant.pills]: "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: { default: 0, [lineAt["block-end"]]: tabsLengths.edge },
    borderBlockStartWidth: { default: 0, [lineAt["block-start"]]: tabsLengths.edge },
    borderInlineEndWidth: { default: 0, [lineAt["inline-end"]]: tabsLengths.edge },
    borderInlineStartWidth: { default: 0, [lineAt["inline-start"]]: tabsLengths.edge },
    borderRadius: {
      default: 0,
      [variant.pills]: `calc(${tabsRadius.pill} + ${tabsLengths.pillsPadding})`,
    },
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexWrap: "wrap",
    gap: {
      default: 0,
      [variant.outline]: tabsLengths.pillsPadding,
      [`${vertical}${variant.pills}`]: tabsLengths.pillsPadding,
    },
    justifyContent: "var(--tabs-justify, flex-start)",
    padding: { default: 0, [variant.pills]: tabsLengths.pillsPadding },
    position: "relative",
  },
});

export type TabsListProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The tabs grow to fill the list, each as wide as the others while its label fits. */
    grow?: boolean;
    /** How the tabs sit along the list, as `justify-content`. */
    justify?: VariableProp<typeof tabsListVariables, "tabs-justify">;
    /** The list's own look, in place of the `variant` of the `Tabs`. */
    variant?: TabsVariant;
  }
>;

const defaults = defaultsOf<TabsListProps>(tabsListVariables)({});

export function TabsList(rawProps: TabsListProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.List");
  const theMarkIsUnstyled = createMarkUnstyled();
  let list: HTMLElement | undefined;
  let from: HTMLElement | null | undefined;
  const [restsOn, setRestsOn] = createSignal<string | null | undefined>(untrack(tabs.selected));
  const comeToRest = () => {
    from = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    setRestsOn(tabs.selected());
  };
  onSettled(comeToRest);
  const unstyled = () =>
    tabs.unstyled() || props.unstyled || theMarkIsUnstyled() || tabs.selectedTab()?.unstyled;
  const slides = () => restsOn() !== tabs.selected() && !tabs.markDrawnBy("app") && !unstyled();
  const { root } = tabs.behaviour.bind(
    createParts(tabsListVariables, styles, props, {
      variables: { "tabs-justify": "justify" },
      keep: ["children", "grow", "variant"],
      mod: () => [memberLook(tabs.look(), props.variant), { grow: props.grow === true }],
      carried: tabs.carried({ root: "list" }),
    }),
    {
      root: {
        slot: "list",
        own: { ref: (element: HTMLElement) => (list = element), onKeyDown: tabs.steps.onKeyDown },
      },
    },
  );
  return (
    <div {...root}>
      {props.children}
      <Show when={slides()}>
        <TabsListMark from={() => from} onStart={() => setRestsOn(undefined)} onRest={comeToRest} />
      </Show>
    </div>
  );
}

TabsList.extend = extend<TabsListProps>;
TabsList.withProps = withProps(TabsList);
