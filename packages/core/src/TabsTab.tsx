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
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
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
    boxShadow: {
      default: null,
      [`[data-selected]${variant.pills}`]: tokens["--osechi-shadow-xs"],
      [`[data-selected]${variant.pills}[data-indicated]`]: "none",
    },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      [`:not([data-selected]):not(${variant.outline})`]: tokens["--osechi-color-muted"],
      [`[data-selected]${variant.pills}`]: tabsColors.pillText,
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
    paddingInline: tokens["--osechi-spacing-md"],
    position: "relative",
    textDecoration: "none",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "color, opacity",
      [variant.outline]: {
        default: "color, opacity, background-color",
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    userSelect: "none",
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
