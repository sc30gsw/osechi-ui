import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Match, Show, Switch } from "solid-js";
import { useAccordion, useAccordionItem } from "#/src/accordion-context.ts";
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
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const left = '[data-chevron-position="left"]';
const onSurface = ':is([data-variant="contained"], [data-variant="separated"])';
const hover = ":hover:not(:disabled):not([data-active])";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  container: {
    margin: 0,
    padding: 0,
    width: "100%",
  },
  root: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      [hover]: tokens["--osechi-color-surface-secondary"],
      [`${onSurface}${hover}`]: tokens["--osechi-color-default"],
    },
    borderStyle: "none",
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
    },
    display: "flex",
    flexDirection: {
      default: "row-reverse",
      [left]: "row",
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: 500,
    gap: tokens["--osechi-spacing-sm"],
    lineHeight: tokens["--osechi-line-height-sm"],
    margin: 0,
    opacity: {
      default: 1,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: `calc(-1 * ${statuses.focusRingWidth})`,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    paddingBlock: tokens["--osechi-spacing-md"],
    paddingInline: tokens["--osechi-spacing-md"],
    textAlign: "start",
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "100%",
  },
  chevron: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
    minWidth: "var(--accordion-chevron-size, auto)",
    transform: {
      default: "rotate(0deg)",
      "[data-rotate]": "rotate(-180deg)",
    },
    transitionDuration: {
      default: "var(--accordion-transition-duration, 250ms)",
      [reducedMotion]: "0s",
    },
    transitionProperty: "transform",
    transitionTimingFunction: tokens["--osechi-ease-out"],
    width: "var(--accordion-chevron-size, auto)",
  },
  label: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  icon: {
    alignItems: "center",
    display: "flex",
    flexShrink: 0,
    justifyContent: "center",
  },
});

export type AccordionControlProps = ElementProps<
  "button",
  typeof styles,
  {
    /** This control's chevron in place of the one the `Accordion` gives. */
    chevron?: JSX.Element;
    /** Drawn beside the label, on the side away from the chevron. */
    icon?: JSX.Element;
  }
>;

const defaults = defaultsOf<AccordionControlProps>("AccordionControl")({});

export function AccordionControl(rawProps: AccordionControlProps) {
  const props = withDefaults(defaults, rawProps);
  const accordion = useAccordion("Accordion.Control");
  const item = useAccordionItem("Accordion.Control");
  const { root, part } = accordion.behaviour.bind(
    createParts("AccordionControl", styles, props, {
      keep: ["chevron", "icon", "children"],
      own: {
        get id() {
          return partId(accordion.baseId(), "control", item.value());
        },
      },
      mod: () => ({
        "accordion-control": true,
        variant: props.variant ?? accordion.variant(),
        active: accordion.isOpen(item.value()),
        "chevron-position": accordion.chevronPosition(),
      }),
      carried: accordion.carried({
        root: "control",
        container: "itemTitle",
        chevron: "chevron",
        label: "label",
        icon: "icon",
      }),
    }),
    {
      root: {
        slot: "trigger",
        props: () => ({ value: item.value(), disabled: booleanAttribute(props.disabled) }),
        own: {
          onClick: (event: MouseEvent & { currentTarget: HTMLButtonElement }) => {
            if (!event.currentTarget.matches(":disabled")) accordion.press(item.value());
          },
          onKeyDown: accordion.onKeyDown,
        },
      },
    },
  );
  const chevron = children(() => {
    const own = props.chevron;
    return rendersSomething(own) ? own : accordion.chevron();
  });
  const label = children(() => props.children);
  const icon = children(() => props.icon);
  const rotated = () => accordion.isOpen(item.value()) && !accordion.disableChevronRotation();
  const control = (
    <button {...root}>
      <Show when={rendersSomething(chevron())}>
        <span
          {...part("chevron")}
          aria-hidden="true"
          data-rotate={rotated() ? "" : undefined}
          data-position={accordion.chevronPosition()}
        >
          {chevron()}
        </span>
      </Show>
      <span {...part("label")}>{label()}</span>
      <Show when={rendersSomething(icon())}>
        <span {...part("icon")} data-chevron-position={accordion.chevronPosition()}>
          {icon()}
        </span>
      </Show>
    </button>
  );
  return (
    <Switch fallback={control}>
      <Match when={accordion.order() === 2}>
        <h2 {...part("container")}>{control}</h2>
      </Match>
      <Match when={accordion.order() === 3}>
        <h3 {...part("container")}>{control}</h3>
      </Match>
      <Match when={accordion.order() === 4}>
        <h4 {...part("container")}>{control}</h4>
      </Match>
      <Match when={accordion.order() === 5}>
        <h5 {...part("container")}>{control}</h5>
      </Match>
      <Match when={accordion.order() === 6}>
        <h6 {...part("container")}>{control}</h6>
      </Match>
    </Switch>
  );
}

AccordionControl.extend = extend<AccordionControlProps>;
AccordionControl.withProps = withProps(AccordionControl);
