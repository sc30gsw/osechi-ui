import * as stylex from "@stylexjs/stylex";
import { createSignal, Show } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { TabsListMark } from "#/src/tabs-list-mark.tsx";
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { tabsListVariables } from "#/src/TabsList.variables.ts";
import {
  memberLook,
  type TabsLineSelectors,
  type TabsOpenSelectors,
  type TabsSelectedTab,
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
  inset: '[data-variant="inset"]',
  "pill-compact": '[data-variant="pill-compact"]',
  contained: '[data-variant="contained"]',
  enclosed: '[data-variant="enclosed"]',
} as const satisfies TabsVariantSelectors;
const lineAt = {
  "block-start": '[data-line="block-start"]',
  "block-end": '[data-line="block-end"]',
  "inline-start": '[data-line="inline-start"]',
  "inline-end": '[data-line="inline-end"]',
} as const satisfies TabsLineSelectors;
const openAt = {
  "block-start": '[data-open="block-start"]',
  "block-end": '[data-open="block-end"]',
  "inline-start": '[data-open="inline-start"]',
  "inline-end": '[data-open="inline-end"]',
} as const satisfies TabsOpenSelectors;

const joined = `calc(-1 * ${tabsLengths.edge})`;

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
    alignSelf: {
      default: null,
      [variant.contained]: { default: "flex-start", "[data-grow]": "stretch" },
    },
    backgroundColor: {
      default: "transparent",
      [variant.pills]: tokens["--osechi-color-fill"],
      [variant.contained]: tokens["--osechi-color-fill"],
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      [variant.outline]: tokens["--osechi-color-muted"],
      [variant.pills]: "transparent",
      [variant.contained]: "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: { default: 0, [lineAt["block-end"]]: tabsLengths.edge },
    borderBlockStartWidth: { default: 0, [lineAt["block-start"]]: tabsLengths.edge },
    borderInlineEndWidth: { default: 0, [lineAt["inline-end"]]: tabsLengths.edge },
    borderInlineStartWidth: { default: 0, [lineAt["inline-start"]]: tabsLengths.edge },
    borderRadius: {
      default: 0,
      [variant.pills]: `calc(${tabsRadius.pill} + ${tabsLengths.pillsPadding})`,
      [variant.contained]: `calc(${tabsRadius.pill} + ${tabsLengths.pillsPadding})`,
    },
    boxSizing: "border-box",
    display: "flex",
    flexDirection: { default: "row", [vertical]: "column" },
    flexWrap: "wrap",
    gap: {
      default: 0,
      [variant["pill-compact"]]: tabsLengths.pillsPadding,
      [variant.contained]: tabsLengths.pillsPadding,
      [`${vertical}${variant.pills}`]: tabsLengths.pillsPadding,
    },
    justifyContent: "var(--tabs-justify, flex-start)",
    marginBlockEnd: { default: null, [openAt["block-end"]]: joined },
    marginBlockStart: { default: null, [openAt["block-start"]]: joined },
    marginInlineEnd: { default: null, [openAt["inline-end"]]: joined },
    marginInlineStart: { default: null, [openAt["inline-start"]]: joined },
    padding: {
      default: 0,
      [variant.pills]: tabsLengths.pillsPadding,
      [variant.contained]: tabsLengths.pillsPadding,
    },
    position: "relative",
    zIndex: { default: null, [variant.enclosed]: 1 },
  },
});

export type TabsListProps = ElementProps<
  "div",
  typeof styles,
  {
    /** The tabs grow to fill the list, each as wide as the others while its label fits. */
    grow?: boolean;
    /** How the tabs sit along the list, as `justify-content`. Does nothing where no room is left, as in a `contained` list or with `grow`. */
    justify?: VariableProp<typeof tabsListVariables, "tabs-justify">;
    /** The list's own look, in place of the `variant` of the `Tabs`. */
    variant?: TabsVariant;
  }
>;

type ListMark = Readonly<Record<"at" | "from", TabsSelectedTab | undefined>>;

const defaults = defaultsOf<TabsListProps>(tabsListVariables)({});

export function TabsList(rawProps: TabsListProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.List");
  const theme = useTheme();
  const slidesTo = (tab: TabsSelectedTab) =>
    !(
      tabs.look().variant === "outline" ||
      tabs.unstyled() ||
      props.unstyled ||
      themeEntryOf(theme(), "TabsIndicator").defaultProps["unstyled"] ||
      tabs.markDrawnBy("app") ||
      tab.unstyled ||
      tab.ownVariant
    );
  const [mark, setMark] = createSignal<ListMark>((before) => {
    const at = tabs.selectedTab();
    const selected = tabs.selected();
    const selectedOneIsYetToJoin = at === undefined && selected !== null;
    if (before && selectedOneIsYetToJoin) return before;
    if (at === undefined || !slidesTo(at)) return { at, from: undefined };
    const left = before?.at?.value === at.value ? undefined : before?.at;
    return { at, from: before?.from ?? left };
  });
  const { root } = tabs.behaviour.bind(
    createParts(tabsListVariables, styles, props, {
      variables: { "tabs-justify": "justify" },
      keep: ["children", "grow", "variant"],
      mod: () => [
        memberLook(tabs.look(), props.variant),
        { grow: props.grow === true, justify: props.justify },
      ],
      carried: tabs.carried({ root: "list" }),
    }),
    {
      root: {
        slot: "list",
        own: { onKeyDown: tabs.steps.onKeyDown },
      },
    },
  );
  return (
    <div {...root}>
      {props.children}
      <Show when={mark().from} keyed>
        {(from) => (
          <TabsListMark
            from={from.element()}
            onRest={() => setMark(({ at }) => ({ at, from: undefined }))}
          />
        )}
      </Show>
    </div>
  );
}

TabsList.extend = extend<TabsListProps>;
TabsList.withProps = withProps(TabsList);
