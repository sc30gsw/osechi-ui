import * as stylex from "@stylexjs/stylex";
import { createMutationObserverTarget } from "@osechi/primitives";
import { createSignal, onSettled, Show } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import {
  type TabsIndicatorProps,
  TabsListMark,
  tabsIndicatorDefaults,
} from "#/src/TabsIndicator.tsx";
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

const whatMovesTabs = {
  attributeFilter: ["class", "style"],
  characterData: true,
  childList: true,
  subtree: true,
} satisfies MutationObserverInit;

const defaults = defaultsOf<TabsListProps>(tabsListVariables)({});

export function TabsList(rawProps: TabsListProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.List");
  const mark = withDefaults(tabsIndicatorDefaults, {} as TabsIndicatorProps);
  const [list, setList] = createSignal<HTMLElement | null>(null);
  const [tabPlaces, setTabPlaces] = createSignal<string>();
  const readTabPlaces = () => {
    setTabPlaces(
      [...(list()?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
        .map(({ offsetLeft, offsetTop }) => `${offsetLeft} ${offsetTop}`)
        .join(),
    );
  };
  onSettled(readTabPlaces);
  createMutationObserverTarget(readTabPlaces, whatMovesTabs, list);
  const unstyled = () =>
    tabs.unstyled() || props.unstyled || mark.unstyled || tabs.selectedTab()?.unstyled;
  const markPlace = () => (tabs.markDrawnBy("app") || unstyled() ? undefined : tabPlaces());
  const { root } = tabs.behaviour.bind(
    createParts(tabsListVariables, styles, props, {
      variables: { "tabs-justify": "justify" },
      keep: ["children", "grow", "variant"],
      mod: () => [memberLook(tabs.look(), props.variant), { grow: props.grow === true }],
      carried: tabs.carried({ root: "list" }),
    }),
    {
      root: { slot: "list", own: { ref: setList, onKeyDown: tabs.steps.onKeyDown } },
    },
  );
  return (
    <div {...root}>
      {props.children}
      <Show when={markPlace()} keyed>
        <TabsListMark />
      </Show>
    </div>
  );
}

TabsList.extend = extend<TabsListProps>;
TabsList.withProps = withProps(TabsList);
