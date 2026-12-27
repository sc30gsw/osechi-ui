import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createMemo, onSettled, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { notBlank, partId } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  memberLook,
  type TabsLineSelectors,
  type TabsVariant,
  type TabsVariantSelectors,
  useTabs,
} from "#/src/tabs-context.ts";
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { tabsLengths, tabsRadius } from "#/src/tabs-shape.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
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
const drawnInForcedColors = {
  default: "solid",
  "@media (forced-colors: active)": { default: "none", "[data-selected]": "solid" },
} as const;

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [`[data-selected]${variant.outline}`]: tokens["--osechi-color-surface"],
      [`[data-selected]${variant.pills}`]: tabsColors.pill,
      [`[data-selected]${variant.pills}[data-indicated]`]: "transparent",
    },
    borderColor: {
      default: "transparent",
      [`[data-selected]${variant.default}`]: tabsColors.line,
      [`[data-selected]${variant.default}[data-indicated]`]: "transparent",
      [`[data-selected]${variant.outline}`]: tokens["--osechi-color-muted"],
    },
    borderStyle: drawnInForcedColors,
    borderBlockEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-end"]}`]: tabsLengths.line,
      [`${variant.outline}${lineAt["block-end"]}`]: 0,
    },
    borderBlockStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-start"]}`]: tabsLengths.line,
      [`${variant.outline}${lineAt["block-start"]}`]: 0,
    },
    borderInlineEndWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-end"]}`]: tabsLengths.line,
      [`${variant.outline}${lineAt["inline-end"]}`]: 0,
    },
    borderInlineStartWidth: {
      default: 0,
      [variant.outline]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-start"]}`]: tabsLengths.line,
      [`${variant.outline}${lineAt["inline-start"]}`]: 0,
    },
    borderStartStartRadius: {
      default: 0,
      [variant.pills]: tabsRadius.pill,
      [`${variant.outline}${lineAt["block-end"]}`]: tabsRadius.corner,
      [`${variant.outline}${lineAt["inline-end"]}`]: tabsRadius.corner,
    },
    borderStartEndRadius: {
      default: 0,
      [variant.pills]: tabsRadius.pill,
      [`${variant.outline}${lineAt["block-end"]}`]: tabsRadius.corner,
      [`${variant.outline}${lineAt["inline-start"]}`]: tabsRadius.corner,
    },
    borderEndStartRadius: {
      default: 0,
      [variant.pills]: tabsRadius.pill,
      [`${variant.outline}${lineAt["block-start"]}`]: tabsRadius.corner,
      [`${variant.outline}${lineAt["inline-end"]}`]: tabsRadius.corner,
    },
    borderEndEndRadius: {
      default: 0,
      [variant.pills]: tabsRadius.pill,
      [`${variant.outline}${lineAt["block-start"]}`]: tabsRadius.corner,
      [`${variant.outline}${lineAt["inline-start"]}`]: tabsRadius.corner,
    },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      [`[data-selected]${variant.pills}`]: tabsColors.pillText,
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    flexBasis: "var(--tabs-basis, auto)",
    flexGrow: "var(--tabs-grow, 0)",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: tokens["--osechi-spacing-xs"],
    height: "2rem",
    justifyContent: "center",
    lineHeight: tokens["--osechi-line-height-sm"],
    marginBlockEnd: {
      default: 0,
      [`${variant.outline}${lineAt["block-end"]}`]: `-${tabsLengths.edge}`,
    },
    marginBlockStart: {
      default: 0,
      [`${variant.outline}${lineAt["block-start"]}`]: `-${tabsLengths.edge}`,
    },
    marginInlineEnd: {
      default: 0,
      [`${variant.outline}${lineAt["inline-end"]}`]: `-${tabsLengths.edge}`,
    },
    marginInlineStart: {
      default: 0,
      [`${variant.outline}${lineAt["inline-start"]}`]: `-${tabsLengths.edge}`,
    },
    minWidth: {
      default: "auto",
      [vertical]: { default: "auto", [variant.pills]: "5rem" },
    },
    opacity: {
      default: 1,
      ":hover:not(:disabled)": { default: 0.7, "[data-selected]": 1 },
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: tokens["--osechi-spacing-md"],
    position: "relative",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "color, background-color, box-shadow, opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}, ${tokens["--osechi-ease-smooth"]}`,
    zIndex: 1,
  },
  tabSection: {
    alignItems: "center",
    display: "inline-flex",
  },
  label: {
    whiteSpace: "nowrap",
  },
});

export type TabsTabProps = ElementProps<
  "button",
  typeof styles,
  {
    /** Pairs the tab with its panel. A blank one throws. */
    value: string;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    /** This tab's line, or its pill, in place of the colour of the `Tabs`; a `Tabs.Indicator` draws the colour of the `Tabs` instead, for a tab of the same `variant`. */
    color?: OsechiColor;
    /** The tab's own look, in place of the `variant` of the `Tabs`. */
    variant?: TabsVariant;
  }
>;

const defaults = defaultsOf<TabsTabProps>("TabsTab")({});

export function TabsTab(rawProps: TabsTabProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Tab");
  const value = () => notBlank("Tabs.Tab", props.value);
  const look = () => memberLook(tabs.look(), props.variant);
  const ownVariant = () => look().variant !== tabs.look().variant;
  const selected = () => tabs.selected() === value();
  const indicated = () => tabs.indicated() && !ownVariant();
  const selfMarked = createMemo(() => selected() && ownVariant());
  onSettled(() => tabs.registerSelfMarkedTab(selfMarked));
  let pressLandedInside = false;
  const { root, part } = tabs.behaviour.bind(
    createParts("TabsTab", styles, props, {
      keep: ["value", "variant", "leftSection", "rightSection", "color", "children"],
      color: {
        filled: { color: "--tabs-color", text: "--tabs-text-color" },
        autoContrast: tabs.autoContrast,
        unless: indicated,
      },
      own: {
        get id() {
          return partId(tabs.baseId(), "tab", value());
        },
      },
      mod: () => [look(), { indicated: indicated(), active: selected() }],
      carried: tabs.carried({ root: "tab", tabSection: "tabSection", label: "tabLabel" }),
    }),
    {
      root: {
        slot: "tab",
        props: () => ({
          value: value(),
          disabled: booleanAttribute(props.disabled),
        }),
        own: {
          ref: tabs.steps.item(value),
          onPointerDown: (event: PointerEvent & { currentTarget: HTMLButtonElement }) => {
            pressLandedInside = event.target !== event.currentTarget;
          },
          onBlur: () => {
            pressLandedInside = false;
          },
          onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLButtonElement }) => {
            if (!pressLandedInside || event.key !== "Tab" || !event.shiftKey) return;
            pressLandedInside = false;
            const tab = event.currentTarget;
            tab.blur();
            tab.focus({ preventScroll: true });
          },
          onClick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
            if (event.defaultPrevented || !tabs.allowTabDeactivation()) return;
            if (tabs.behaviour.api.getValue() !== value()) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            tabs.behaviour.api.setValue(null, { reason: "item-press", event });
          },
        },
      },
    },
  );
  const leftSection = children(() => props.leftSection);
  const label = children(() => props.children);
  const rightSection = children(() => props.rightSection);
  return (
    <button {...root} tabindex={props.tabindex ?? root.tabindex}>
      <Show when={rendersSomething(leftSection())}>
        <span {...part("tabSection")} data-position="left">
          {leftSection()}
        </span>
      </Show>
      <Show when={rendersSomething(label())}>
        <span {...part("label")}>{label()}</span>
      </Show>
      <Show when={rendersSomething(rightSection())}>
        <span {...part("tabSection")} data-position="right">
          {rightSection()}
        </span>
      </Show>
    </button>
  );
}

TabsTab.extend = extend<TabsTabProps>;
TabsTab.withProps = withProps(TabsTab);
