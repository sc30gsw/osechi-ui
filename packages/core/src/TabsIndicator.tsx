import * as stylex from "@stylexjs/stylex";
import { onSettled, Show } from "solid-js";
import { onceStill, startPendingTransitions } from "#/src/after-transitions.ts";
import { tabsIndicator } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import {
  lookAttributes,
  type TabsLineSelectors,
  type TabsVariantSelectors,
  useTabs,
} from "#/src/tabs-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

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
    backgroundColor: {
      default: "transparent",
      [variant.outline]: tokens["--osechi-color-surface"],
      [variant.pills]: tabsColors.pill,
    },
    borderColor: {
      default: tabsColors.line,
      [variant.outline]: tokens["--osechi-color-border"],
      [variant.pills]: "transparent",
    },
    borderStyle: "solid",
    borderBlockEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-end"]}`]: tabsLengths.line,
    },
    borderBlockStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-start"]}`]: tabsLengths.line,
    },
    borderInlineEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-end"]}`]: tabsLengths.line,
    },
    borderInlineStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-start"]}`]: tabsLengths.line,
    },
    borderRadius: {
      default: 0,
      [variant.outline]: tabsRadius.pill,
      [variant.pills]: tabsRadius.pill,
    },
    boxShadow: { default: null, [variant.pills]: tokens["--osechi-shadow-xs"] },
    boxSizing: "border-box",
    height: "var(--active-tab-height)",
    left: "var(--active-tab-left)",
    opacity: {
      default: 0,
      "[data-visible]": { default: 1, "[data-self-marked]": 0 },
    },
    pointerEvents: "none",
    position: "absolute",
    top: "var(--active-tab-top)",
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "left, top, width, height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
    width: "var(--active-tab-width)",
    zIndex: 0,
  },
});

export type TabsIndicatorProps = ElementProps<"span", typeof styles>;

const indicatorMeasures = [
  "--active-tab-left",
  "--active-tab-right",
  "--active-tab-top",
  "--active-tab-bottom",
  "--active-tab-width",
  "--active-tab-height",
] as const;

const defaults = defaultsOf<TabsIndicatorProps>("TabsIndicator")({});

function TabsMark(rawProps: TabsIndicatorProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Indicator");
  tabs.behaviour.use(tabsIndicator);
  const { root } = tabs.behaviour.bind(
    createParts("TabsIndicator", styles, props, {
      keep: ["children"],
      color: { filled: { color: "--tabs-color" }, color: () => tabs.selectedTab()?.color },
      mod: () => [
        lookAttributes(tabs.look()),
        { "self-marked": tabs.selectedTab()?.ownVariant === true },
      ],
      carried: tabs.carried({}),
    }),
    { root: { slot: "indicator", measures: indicatorMeasures } },
  );
  return <span {...root}>{props.children}</span>;
}

export function createMarkUnstyled() {
  const given: TabsIndicatorProps = {};
  const props = withDefaults(defaults, given);
  return () => props.unstyled;
}

function placeOver(mark: HTMLElement, tab: HTMLElement) {
  const list = mark.offsetParent;
  const [over] = tab.getClientRects();
  if (!(list instanceof HTMLElement) || over === undefined) return;
  const inside = list.getBoundingClientRect();
  const scaleX = inside.width / list.offsetWidth;
  const scaleY = inside.height / list.offsetHeight;
  const place: Partial<Record<(typeof indicatorMeasures)[number], number>> = {
    "--active-tab-left": (over.left - inside.left) / scaleX - list.clientLeft + list.scrollLeft,
    "--active-tab-top": (over.top - inside.top) / scaleY - list.clientTop + list.scrollTop,
    "--active-tab-width": over.width / scaleX,
    "--active-tab-height": over.height / scaleY,
  };
  for (const [name, length] of Object.entries(place)) mark.style.setProperty(name, `${length}px`);
  startPendingTransitions(mark);
}

export function TabsListMark(props: { from: HTMLElement | undefined; onRest: () => void }) {
  const tabs = useTabs("Tabs.List");
  let mark: HTMLElement | undefined;
  onSettled(() => {
    let gone = false;
    const release = tabs.drawMark({ drawnBy: "list" });
    if (mark && props.from) placeOver(mark, props.from);
    const frame = requestAnimationFrame(() =>
      onceStill(mark, () => {
        if (!gone) props.onRest();
      }),
    );
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      release();
    };
  });
  return <TabsMark ref={(element: HTMLElement) => (mark = element)} />;
}

export function TabsIndicator(props: TabsIndicatorProps) {
  const tabs = useTabs("Tabs.Indicator");
  onSettled(() => tabs.drawMark({ drawnBy: "app" }));
  return (
    <Show when={!tabs.markDrawnBy("list")}>
      <TabsMark {...props} />
    </Show>
  );
}

TabsIndicator.extend = extend<TabsIndicatorProps>;
TabsIndicator.withProps = withProps(TabsIndicator);
