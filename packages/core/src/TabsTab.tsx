import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { partId } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { useTabs } from "#/src/tabs-context.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { tabsColors } from "#/src/tabs-colors.stylex.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const line = "0.125rem";
const edge = "1px";
const pill = `var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-3xl"]}))`;
const corner = `var(--tabs-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]}))`;
const outline = '[data-variant="outline"]';
const underline = '[data-variant="default"]';
const pills = '[data-variant="pills"]';
const vertical = '[data-orientation="vertical"]';
const right = '[data-placement="right"]';
const inverted = "[data-inverted]";
const drawnInForcedColors = {
  default: "solid",
  "@media (forced-colors: active)": { default: "none", "[data-selected]": "solid" },
} as const;

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      '[data-selected][data-variant="outline"]': tokens["--osechi-color-surface"],
      '[data-selected][data-variant="pills"]': tabsColors.pill,
      '[data-selected][data-variant="pills"][data-indicated]': "transparent",
    },
    borderBlockEndColor: {
      default: "transparent",
      '[data-selected][data-variant="default"]': tabsColors.line,
      '[data-selected][data-variant="default"][data-indicated]': "transparent",
      '[data-selected][data-variant="outline"]': tokens["--osechi-color-border"],
    },
    borderBlockEndStyle: drawnInForcedColors,
    borderBlockEndWidth: {
      default: 0,
      [underline]: { default: line, [vertical]: 0, [inverted]: 0 },
      [outline]: { default: 0, [vertical]: edge, [inverted]: edge },
    },
    borderBlockStartColor: {
      default: "transparent",
      '[data-selected][data-variant="default"]': tabsColors.line,
      '[data-selected][data-variant="default"][data-indicated]': "transparent",
      '[data-selected][data-variant="outline"]': tokens["--osechi-color-border"],
    },
    borderBlockStartStyle: drawnInForcedColors,
    borderBlockStartWidth: {
      default: 0,
      [underline]: { default: 0, [inverted]: line },
      [outline]: { default: edge, [inverted]: 0 },
    },
    borderInlineEndColor: {
      default: "transparent",
      '[data-selected][data-variant="default"]': tabsColors.line,
      '[data-selected][data-variant="default"][data-indicated]': "transparent",
      '[data-selected][data-variant="outline"]': tokens["--osechi-color-border"],
    },
    borderInlineEndStyle: drawnInForcedColors,
    borderInlineEndWidth: {
      default: 0,
      [underline]: { default: 0, [right]: line },
      [outline]: { default: edge, [vertical]: { default: 0, [right]: edge } },
    },
    borderInlineStartColor: {
      default: "transparent",
      '[data-selected][data-variant="default"]': tabsColors.line,
      '[data-selected][data-variant="default"][data-indicated]': "transparent",
      '[data-selected][data-variant="outline"]': tokens["--osechi-color-border"],
    },
    borderInlineStartStyle: drawnInForcedColors,
    borderInlineStartWidth: {
      default: 0,
      [underline]: { default: 0, [vertical]: { default: line, [right]: 0 } },
      [outline]: { default: edge, [right]: 0 },
    },
    borderEndEndRadius: {
      default: 0,
      [outline]: { default: 0, [inverted]: corner, [right]: corner },
      [pills]: pill,
    },
    borderEndStartRadius: {
      default: 0,
      [outline]: { default: 0, [inverted]: corner, [vertical]: { default: corner, [right]: 0 } },
      [pills]: pill,
    },
    borderStartEndRadius: {
      default: 0,
      [outline]: { default: corner, [inverted]: 0, [vertical]: { default: 0, [right]: corner } },
      [pills]: pill,
    },
    borderStartStartRadius: {
      default: 0,
      [outline]: { default: corner, [inverted]: 0, [right]: 0 },
      [pills]: pill,
    },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-text"],
      '[data-selected][data-variant="pills"]': tabsColors.pillText,
    },
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    flexGrow: "var(--tabs-grow, 0)",
    fontFamily: "inherit",
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: 500,
    gap: tokens["--osechi-spacing-xs"],
    height: "2rem",
    justifyContent: "center",
    lineHeight: tokens["--osechi-line-height-sm"],
    marginBlockEnd: {
      default: 0,
      [outline]: { default: `-${edge}`, [vertical]: 0, [inverted]: 0 },
    },
    marginBlockStart: {
      default: 0,
      [outline]: { default: 0, [inverted]: `-${edge}` },
    },
    marginInlineEnd: {
      default: 0,
      [outline]: { default: 0, [vertical]: { default: `-${edge}`, [right]: 0 } },
    },
    marginInlineStart: {
      default: 0,
      [outline]: { default: 0, [right]: `-${edge}` },
    },
    minWidth: {
      default: "auto",
      [vertical]: { default: "auto", [pills]: "5rem" },
    },
    opacity: {
      default: 1,
      ":hover": { default: 0.7, "[data-selected]": 1, ":disabled": statuses.disabledOpacity },
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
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
    value: string;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    /** This tab's line, or its pill, in place of the colour of the `Tabs`. */
    color?: OsechiColor;
  }
>;

const defaults = defaultsOf<TabsTabProps>("TabsTab")({});

export function TabsTab(rawProps: TabsTabProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Tab");
  let pressLandedInside = false;
  const { root, part } = tabs.behaviour.bind(
    createParts("TabsTab", styles, props, {
      keep: ["value", "leftSection", "rightSection", "color", "children"],
      color: {
        filled: { color: "--tabs-color", text: "--tabs-text-color" },
        autoContrast: tabs.autoContrast,
      },
      own: {
        get id() {
          return partId(tabs.baseId(), "tab", props.value);
        },
      },
      mod: () => [
        tabs.look(),
        { indicated: tabs.indicated(), active: tabs.selected() === props.value },
      ],
      carried: tabs.carried({ root: "tab", tabSection: "tabSection", label: "tabLabel" }),
    }),
    {
      root: {
        slot: "tab",
        props: () => ({
          value: props.value,
          disabled: booleanAttribute(props.disabled),
        }),
        own: {
          ref: tabs.steps.item(() => props.value),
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
            if (!tabs.allowTabDeactivation()) return;
            if (tabs.behaviour.api.getValue() !== props.value) return;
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
    <button {...root}>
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
