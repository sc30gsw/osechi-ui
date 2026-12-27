import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { buttonAttributes, buttonType, isNativeButton } from "#/src/button-behaviour.ts";
import { children, createMemo, onSettled, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { notBlank, partId } from "#/src/headless.ts";
import { opensElsewhere, pressesALink } from "#/src/tab-link.ts";
import { callHandler } from "#/src/call-handler.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  memberLook,
  type TabsLineSelectors,
  type TabsOpenSelectors,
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
const filled =
  ':is([data-variant="pills"], [data-variant="pill-compact"], [data-variant="contained"])';
const drawnInForcedColors = {
  default: "solid",
  "@media (forced-colors: active)": { default: "none", "[data-selected]": "solid" },
} as const;

const edgeInForcedColors = {
  default: 0,
  "@media (forced-colors: active)": tabsLengths.edge,
} as const;

const drawsItsMark = "[data-selected]:not([data-indicated])";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [`${drawsItsMark}${variant.outline}`]: tokens["--osechi-color-surface"],
      [`${drawsItsMark}${variant.pills}`]: tabsColors.pill,
      [`${drawsItsMark}${variant["pill-compact"]}`]: tabsColors.compactPill,
      [`${drawsItsMark}${variant.contained}`]: tokens["--osechi-color-segment"],
      [`${drawsItsMark}${variant.enclosed}`]: tokens["--osechi-color-surface"],
    },
    borderColor: {
      default: "transparent",
      [`${drawsItsMark}${variant.default}`]: tabsColors.line,
      [`${drawsItsMark}${variant.outline}`]: tokens["--osechi-color-border"],
      [`${drawsItsMark}${variant.enclosed}`]: tokens["--osechi-color-border"],
    },
    borderRadius: {
      default: 0,
      [variant.outline]: tabsRadius.pill,
      [variant.pills]: tabsRadius.pill,
      [variant["pill-compact"]]: tabsRadius.pill,
      [variant.contained]: tabsRadius.pill,
      [variant.enclosed]: tabsRadius.card,
    },
    borderStartStartRadius: {
      default: null,
      [openAt["block-start"]]: 0,
      [openAt["inline-start"]]: 0,
    },
    borderStartEndRadius: {
      default: null,
      [openAt["block-start"]]: 0,
      [openAt["inline-end"]]: 0,
    },
    borderEndStartRadius: {
      default: null,
      [openAt["block-end"]]: 0,
      [openAt["inline-start"]]: 0,
    },
    borderEndEndRadius: {
      default: null,
      [openAt["block-end"]]: 0,
      [openAt["inline-end"]]: 0,
    },
    borderBlockEndColor: {
      default: null,
      [`${drawsItsMark}${openAt["block-end"]}`]: "transparent",
    },
    borderBlockStartColor: {
      default: null,
      [`${drawsItsMark}${openAt["block-start"]}`]: "transparent",
    },
    borderInlineEndColor: {
      default: null,
      [`${drawsItsMark}${openAt["inline-end"]}`]: "transparent",
    },
    borderInlineStartColor: {
      default: null,
      [`${drawsItsMark}${openAt["inline-start"]}`]: "transparent",
    },
    borderStyle: drawnInForcedColors,
    borderBlockEndWidth: {
      default: 0,
      [filled]: edgeInForcedColors,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-end"]}`]: tabsLengths.line,
    },
    borderBlockStartWidth: {
      default: 0,
      [filled]: edgeInForcedColors,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["block-start"]}`]: tabsLengths.line,
    },
    borderInlineEndWidth: {
      default: 0,
      [filled]: edgeInForcedColors,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-end"]}`]: tabsLengths.line,
    },
    borderInlineStartWidth: {
      default: 0,
      [filled]: edgeInForcedColors,
      [variant.outline]: tabsLengths.edge,
      [variant.enclosed]: tabsLengths.edge,
      [`${variant.default}${lineAt["inline-start"]}`]: tabsLengths.line,
    },
    boxShadow: {
      default: null,
      [`${drawsItsMark}${variant.pills}`]: tokens["--osechi-shadow-xs"],
      [`${drawsItsMark}${variant.contained}`]: tokens["--osechi-shadow-xs"],
    },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      ":not([data-selected])": tokens["--osechi-color-muted"],
      [`[data-selected]${variant.pills}`]: tabsColors.pillText,
      [`[data-selected]${variant["pill-compact"]}`]: tabsColors.compactPillText,
      [`[data-selected]${variant.contained}`]: tokens["--osechi-color-segment-foreground"],
    },
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "inline-flex",
    flexBasis: "var(--tabs-basis, auto)",
    flexGrow: "var(--tabs-grow, 0)",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: tokens["--osechi-spacing-xs"],
    height: {
      default: "2rem",
      [variant["pill-compact"]]: "1.625rem",
      [variant.inset]: "2.5rem",
    },
    justifyContent: "center",
    lineHeight: tokens["--osechi-line-height-sm"],
    minWidth: {
      default: "auto",
      [vertical]: { default: "auto", [variant.pills]: "5rem" },
    },
    opacity: {
      default: 1,
      ":hover:not(:disabled, [data-disabled]):not([data-selected])": {
        default: null,
        "@media (hover: hover)": 0.7,
      },
      ":active:not(:disabled, [data-disabled]):not([data-selected])": 0.7,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInline: {
      default: tokens["--osechi-spacing-md"],
      [variant["pill-compact"]]: tokens["--osechi-spacing-sm"],
    },
    position: "relative",
    textDecoration: "none",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "color, opacity",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
    zIndex: 1,
    "::after": {
      borderColor: tabsColors.line,
      borderRadius: tabsLengths.insetLine,
      borderStyle: "solid",
      borderWidth: `calc(${tabsLengths.insetLine} / 2)`,
      content: { default: null, [`${drawsItsMark}${variant.inset}`]: '""' },
      insetBlock: {
        default: "auto",
        [`${variant.inset}${lineAt["block-start"]}`]: "0 auto",
        [`${variant.inset}${lineAt["block-end"]}`]: "auto 0",
        [`${variant.inset}${lineAt["inline-start"]}`]: tokens["--osechi-spacing-xs"],
        [`${variant.inset}${lineAt["inline-end"]}`]: tokens["--osechi-spacing-xs"],
      },
      insetInline: {
        default: "auto",
        [`${variant.inset}${lineAt["block-start"]}`]: tokens["--osechi-spacing-md"],
        [`${variant.inset}${lineAt["block-end"]}`]: tokens["--osechi-spacing-md"],
        [`${variant.inset}${lineAt["inline-start"]}`]: "0 auto",
        [`${variant.inset}${lineAt["inline-end"]}`]: "auto 0",
      },
      pointerEvents: "none",
      position: "absolute",
    },
  },
  tabSection: {
    alignItems: "center",
    display: "inline-flex",
  },
  label: {
    whiteSpace: "nowrap",
  },
});

export type TabsTabProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** Pairs the tab with its panel. A blank one throws. */
    value: string;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    /** This tab's line, or its pill, in place of the colour of the `Tabs`. */
    color?: OsechiColor;
    /** The tab's own look, in place of the `variant` of the `Tabs`. */
    variant?: TabsVariant;
    disabled?: boolean;
  }
>;

const defaults = defaultsOf<TabsTabProps>("TabsTab")({ component: "button" });

export function TabsTab<T extends ValidComponent = "button">(props: TabsTabProps<T>): JSX.Element;
export function TabsTab(props: TabsTabProps): JSX.Element;
export function TabsTab(rawProps: TabsTabProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Tab");
  const value = () => notBlank("Tabs.Tab", props.value);
  const look = () => memberLook(tabs.look(), props.variant);
  const ownVariant = () => look().variant !== tabs.look().variant;
  const selected = () => tabs.selected() === value();
  const indicated = () => tabs.indicated() && !ownVariant();
  let element: HTMLElement | undefined;
  const joinSteps = tabs.steps.item(value);
  const selectedTab = createMemo(() =>
    selected()
      ? {
          value: value(),
          element: () => element,
          ownVariant: ownVariant(),
          unstyled: props.unstyled,
          color: props.color,
        }
      : undefined,
  );
  onSettled(() => tabs.registerTab(selectedTab));
  let pressLandedInside = false;
  const { root, part } = tabs.behaviour.bind(
    createParts("TabsTab", styles, props, {
      owns: (key: PropertyKey) => key === "onClick",
      keep: ["value", "variant", "leftSection", "rightSection", "color", "disabled", "children"],
      color: {
        filled: { color: "--tabs-color", text: "--tabs-text-color" },
        autoContrast: tabs.autoContrast,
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
        ours: ["type"],
        props: () => ({
          value: value(),
          disabled: booleanAttribute(props.disabled),
        }),
        own: {
          ref: (tab: HTMLElement) => {
            element = tab;
            joinSteps(tab);
          },
          onPointerDown: (event: PointerEvent & { currentTarget: HTMLElement }) => {
            pressLandedInside = event.target !== event.currentTarget;
          },
          onBlur: () => {
            pressLandedInside = false;
          },
          onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
            if (pressesALink(event)) {
              event.preventDefault();
              tabs.pressByKey(event.currentTarget);
              return;
            }
            if (!pressLandedInside || event.key !== "Tab" || !event.shiftKey) return;
            pressLandedInside = false;
            const tab = event.currentTarget;
            tab.blur();
            tab.focus({ preventScroll: true });
          },
          onClick: (event: MouseEvent & { currentTarget: HTMLElement }) => {
            if (booleanAttribute(props.disabled)) {
              event.preventDefault();
              return;
            }
            callHandler(props.onClick, event);
            if (event.defaultPrevented || !tabs.allowTabDeactivation()) return;
            if (tabs.pressedByAStep() || opensElsewhere(event)) return;
            if (tabs.behaviour.api.getValue() !== value()) return;
            event.preventDefault();
            event.currentTarget.focus({ preventScroll: true });
            tabs.behaviour.api.setValue(null, { reason: "item-press", event });
          },
        },
      },
    },
  );
  const Root = dynamic(() => props.renderRoot ?? props.component);
  const leftSection = children(() => props.leftSection);
  const label = children(() => props.children);
  const rightSection = children(() => props.rightSection);
  return (
    <Root
      {...root}
      {...buttonAttributes(
        props,
        buttonType(props),
        isNativeButton(props) ? { disabled: props.disabled } : { ariaDisabled: props.disabled },
      )}
      tabindex={props.tabindex ?? root.tabindex}
    >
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
    </Root>
  );
}

TabsTab.extend = extend<TabsTabProps>;
const generic: <T extends ValidComponent = "button">(props: TabsTabProps<T>) => JSX.Element =
  TabsTab;
TabsTab.withProps = withProps(generic);
