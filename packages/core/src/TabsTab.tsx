import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { booleanAttribute } from "#/src/css-syntax.ts";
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
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: tokens["--osechi-color-body"],
    borderBlockEndColor: primaryColors["6"],
    borderBlockEndStyle: {
      default: "none",
      "[data-selected]": {
        default: "solid",
        '[data-orientation="vertical"]': "none",
        "[data-indicated]": "none",
      },
    },
    borderBlockEndWidth: "0.125rem",
    borderBlockStartWidth: 0,
    borderInlineEndColor: primaryColors["6"],
    borderInlineEndStyle: {
      default: "none",
      "[data-selected]": {
        default: "none",
        '[data-orientation="vertical"]': {
          default: "solid",
          "[data-indicated]": "none",
        },
      },
    },
    borderInlineEndWidth: "0.125rem",
    borderInlineStartWidth: 0,
    color: {
      default: tokens["--osechi-color-text"],
      "[data-selected]": primaryColors["9"],
    },
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    fontFamily: "inherit",
    fontSize: tokens["--osechi-font-size-md"],
    gap: tokens["--osechi-spacing-xs"],
    lineHeight: tokens["--osechi-line-height-md"],
    opacity: {
      default: 1,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: "0.125rem",
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    paddingBlockEnd: {
      default: "0.5rem",
      "[data-selected]": {
        default: "0.375rem",
        '[data-orientation="vertical"]': "0.5rem",
        "[data-indicated]": "0.5rem",
      },
    },
    paddingBlockStart: "0.5rem",
    paddingInlineEnd: {
      default: tokens["--osechi-spacing-md"],
      "[data-selected]": {
        default: tokens["--osechi-spacing-md"],
        '[data-orientation="vertical"]': {
          default: `calc(${tokens["--osechi-spacing-md"]} - 0.125rem)`,
          "[data-indicated]": tokens["--osechi-spacing-md"],
        },
      },
    },
    paddingInlineStart: tokens["--osechi-spacing-md"],
    transitionDuration: "120ms",
    transitionProperty: {
      default: "color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
  },
  leftSection: {
    alignItems: "center",
    display: "inline-flex",
  },
  label: {
    whiteSpace: "nowrap",
  },
  rightSection: {
    alignItems: "center",
    display: "inline-flex",
  },
});

export type TabsTabProps = ElementProps<
  "button",
  typeof styles,
  { value: string; leftSection?: JSX.Element; rightSection?: JSX.Element }
>;

const defaults = defaultsOf<TabsTabProps>("TabsTab")({});

export function TabsTab(rawProps: TabsTabProps) {
  const props = withDefaults(defaults, rawProps);
  const tabs = useTabs("Tabs.Tab");
  let pressLandedInside = false;
  const { root, part } = tabs.behaviour.bind(
    createParts("TabsTab", styles, props, {
      keep: ["value", "leftSection", "rightSection", "children"],
      own: {
        get id() {
          return partId(tabs.baseId(), "tab", props.value);
        },
      },
      mod: () => ({ indicated: tabs.indicated(), active: tabs.selected() === props.value }),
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
        <span {...part("leftSection")}>{leftSection()}</span>
      </Show>
      <Show when={rendersSomething(label())}>
        <span {...part("label")}>{label()}</span>
      </Show>
      <Show when={rendersSomething(rightSection())}>
        <span {...part("rightSection")}>{rightSection()}</span>
      </Show>
    </button>
  );
}

TabsTab.extend = extend<TabsTabProps>;
TabsTab.withProps = withProps(TabsTab);
