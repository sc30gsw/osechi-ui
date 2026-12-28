import type { JSX } from "@solidjs/web";
import { AccordionChevron } from "@osechi/core";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  isNamedSize,
  rendersSomething,
  sizeMod,
  stableClass,
  type VariableProp,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { primaryColors } from "@osechi/core/authoring/primary-colors.stylex";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import { writingDirection } from "@osechi/core/authoring/writing-direction.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, For, Show } from "solid-js";
import { calendarHeaderVariables } from "#/src/CalendarHeader.variables.ts";
import { useLevelCarrier } from "#/src/internal-carrier-contexts.tsx";
import { createLevelSelects } from "#/src/internal-level-select.ts";
import { useTabIndex } from "#/src/internal-tab-index.tsx";
import type {
  CalendarHeaderLevelSettings,
  CalendarHeaderSettings,
} from "#/src/internal-shared-settings.ts";

const onRightToLeft = `:where(${writingDirection.rightToLeft})`;

const styles = stylex.create({
  root: {
    "--dch-control-size": {
      default: "2.25rem",
      '[data-size="xs"]': "1.875rem",
      '[data-size="sm"]': "2.25rem",
      '[data-size="md"]': "2.625rem",
      '[data-size="lg"]': "3rem",
      '[data-size="xl"]': "3.375rem",
    },
    "--dch-fz": {
      default: "calc(var(--dch-control-size) * 7 / 18)",
      '[data-size="xs"]': tokens["--osechi-font-size-xs"],
      '[data-size="sm"]': tokens["--osechi-font-size-sm"],
      '[data-size="md"]': tokens["--osechi-font-size-md"],
      '[data-size="lg"]': tokens["--osechi-font-size-lg"],
      '[data-size="xl"]': tokens["--osechi-font-size-xl"],
    },
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    justifyContent: "space-between",
    maxWidth: {
      default: "calc(var(--dch-control-size) * 8 + 0.4375rem)",
      "[data-full-width]": "none",
    },
    paddingBlockEnd: "1rem",
    width: { default: null, "[data-full-width]": "100%" },
  },
  calendarHeaderControl: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled, [data-disabled])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      ":active:not(:disabled, [data-disabled])": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: primaryColors["9"],
    cursor: { default: "pointer", ":disabled": "not-allowed", "[data-disabled]": "not-allowed" },
    display: "flex",
    flexShrink: 0,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-md"],
    height: "var(--dch-control-size)",
    justifyContent: "center",
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    touchAction: "manipulation",
    transform: { default: null, ":active:not(:disabled, [data-disabled])": "scale(0.95)" },
    transitionDuration: `${tokens["--osechi-duration-normal"]}, ${tokens["--osechi-duration-fast"]}`,
    transitionProperty: {
      default: "transform, background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    width: "var(--dch-control-size)",
  },
  calendarHeaderControlIcon: {
    height: "45%",
    transform: {
      default: null,
      '[data-direction="next"]': { default: "rotate(270deg)", [onRightToLeft]: "rotate(90deg)" },
      '[data-direction="previous"]': {
        default: "rotate(90deg)",
        [onRightToLeft]: "rotate(270deg)",
      },
    },
    width: "45%",
  },
  calendarHeaderLevel: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:disabled, [data-static])": {
        default: null,
        "@media (hover: hover)": tokens["--osechi-color-default"],
      },
      ":active:not(:disabled, [data-static])": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: { default: "pointer", ":disabled": "not-allowed", "[data-static]": "default" },
    display: "flex",
    flexBasis: "0%",
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "var(--dch-fz)",
    fontWeight: 500,
    gap: { default: null, "[data-native-level-select]": "0.75rem" },
    height: "var(--dch-control-size)",
    justifyContent: "center",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    padding: 0,
    textTransform: "capitalize",
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
  },
  calendarHeaderSelect: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    backgroundImage:
      "linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%)",
    backgroundPosition: {
      default: "right 0.25rem center, right 0 center",
      [onRightToLeft]: "left 0 center, left 0.25rem center",
    },
    backgroundRepeat: "no-repeat",
    backgroundSize: "0.25rem 0.25rem",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-lg"]})`,
    borderStyle: "none",
    borderWidth: 0,
    color: "inherit",
    cursor: { default: "pointer", ":disabled": "not-allowed" },
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: "inherit",
    height: "100%",
    opacity: { default: null, ":disabled": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: 0,
    paddingInlineEnd: "0.875rem",
    paddingInlineStart: 0,
    textTransform: "inherit",
  },
});

export type CalendarHeaderProps = ElementProps<
  "div",
  typeof styles,
  CalendarHeaderSettings &
    CalendarHeaderLevelSettings & {
      /** Shown between the two arrows, such as the month. A screen reader is told when it changes while `hasNextLevel` stays the same. */
      label: JSX.Element;
      previousDisabled?: boolean;
      nextDisabled?: boolean;
      /** Height of the controls: `xs` to `xl`, a number of pixels or any CSS length. The text and the greatest width of the header grow with it. */
      size?: VariableProp<
        typeof calendarHeaderVariables,
        "dch-control-size",
        "xs" | "sm" | "md" | "lg" | "xl" | (string & {}) | number
      >;
      /** Not taken: `label` and the icons are the content. */
      children?: never;
    }
>;

const everyControl = ["previous", "level", "next"] as const;

const defaults = defaultsOf<CalendarHeaderProps>(calendarHeaderVariables)({
  hasNextLevel: true,
  nextLabel: "Next",
  previousLabel: "Previous",
  size: "sm",
  withNext: true,
  withPrevious: true,
});

export function CalendarHeader(rawProps: CalendarHeaderProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const selects = createLevelSelects();
  const { root, part } = createParts(calendarHeaderVariables, styles, props, {
    keep: [
      "label",
      "levelControlAriaLabel",
      "onLevelClick",
      "hasNextLevel",
      "previousLabel",
      "nextLabel",
      "previousIcon",
      "nextIcon",
      "onPrevious",
      "onNext",
      "previousDisabled",
      "nextDisabled",
      "withPrevious",
      "withNext",
      "headerControlsOrder",
      "size",
      "fullWidth",
      "children",
    ],
    variables: { "dch-control-size": () => (isNamedSize(props.size) ? undefined : props.size) },
    mod: () => [sizeMod(props.size), { fullWidth: props.fullWidth }],
    carried: useLevelCarrier()?.({
      root: "calendarHeader",
      calendarHeaderControl: "calendarHeaderControl",
      calendarHeaderControlIcon: "calendarHeaderControlIcon",
      calendarHeaderLevel: "calendarHeaderLevel",
      calendarHeaderSelect: "calendarHeaderSelect",
    }),
    attributesOf: { calendarHeaderLevel: () => ({ disabled: !props.hasNextLevel }) },
  });
  const tabIndex = useTabIndex();
  const previousIcon = children(() => props.previousIcon);
  const nextIcon = children(() => props.nextIcon);
  const turn = (
    direction: "previous" | "next",
    given: { isShown: () => boolean; icon: () => JSX.Element; press: () => void },
  ) => (
    <Show when={given.isShown()}>
      <button
        type="button"
        {...part("calendarHeaderControl")}
        data-direction={direction}
        data-disabled={props[`${direction}Disabled`] ? "" : undefined}
        disabled={props[`${direction}Disabled`]}
        tabindex={tabIndex(!props[`${direction}Disabled`])}
        aria-label={props[`${direction}Label`]}
        onClick={given.press}
      >
        <Show
          when={rendersSomething(given.icon())}
          fallback={
            <span {...part("calendarHeaderControlIcon")} data-direction={direction}>
              <AccordionChevron size={props.unstyled ? undefined : "100%"} />
            </span>
          }
        >
          {given.icon()}
        </Show>
      </button>
    </Show>
  );
  const levelControl = () => (
    <Show
      when={props.hasNextLevel}
      fallback={
        <div
          aria-live="polite"
          {...part("calendarHeaderLevel")}
          data-level-control=""
          data-static=""
          aria-label={props.levelControlAriaLabel}
          tabindex={-1}
        >
          {props.label}
        </div>
      }
    >
      <button
        type="button"
        aria-live="polite"
        {...part("calendarHeaderLevel")}
        data-level-control=""
        data-static={undefined}
        disabled={false}
        aria-label={props.levelControlAriaLabel}
        tabindex={tabIndex(true)}
        onClick={() => props.onLevelClick?.()}
      >
        {props.label}
      </button>
    </Show>
  );
  const controls = {
    previous: () =>
      turn("previous", {
        isShown: () => props.withPrevious,
        icon: previousIcon,
        press: () => props.onPrevious?.(),
      }),
    level: () => (
      <Show when={selects?.isShown() && selects} fallback={levelControl()}>
        {(shown) => (
          <div {...part("calendarHeaderLevel")} data-static="" data-native-level-select="">
            <For each={shown().fields()}>
              {(field) => (
                <select
                  {...part("calendarHeaderSelect")}
                  data-select={field}
                  disabled={shown().isDisabled()}
                  aria-label={props.levelControlAriaLabel ?? (field === "month" ? "Month" : "Year")}
                  onChange={(event) => shown().choose(field, event.currentTarget)}
                >
                  <For each={shown().optionsOf(field)}>
                    {(option) => (
                      <option
                        value={option.value}
                        selected={option.value === shown().chosenOf(field)}
                      >
                        {option.label}
                      </option>
                    )}
                  </For>
                </select>
              )}
            </For>
          </div>
        )}
      </Show>
    ),
    next: () =>
      turn("next", {
        isShown: () => props.withNext,
        icon: nextIcon,
        press: () => props.onNext?.(),
      }),
  };
  return (
    <div {...root}>
      <For each={props.headerControlsOrder ?? everyControl}>{(control) => controls[control]()}</For>
    </div>
  );
}

CalendarHeader.classes = {
  root: stableClass("CalendarHeader", "root"),
  calendarHeaderControl: stableClass("CalendarHeader", "calendarHeaderControl"),
  calendarHeaderControlIcon: stableClass("CalendarHeader", "calendarHeaderControlIcon"),
  calendarHeaderLevel: stableClass("CalendarHeader", "calendarHeaderLevel"),
  calendarHeaderSelect: stableClass("CalendarHeader", "calendarHeaderSelect"),
};
CalendarHeader.extend = extend<CalendarHeaderProps>;
CalendarHeader.withProps = withProps(CalendarHeader);

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    CalendarHeader: CalendarHeaderProps;
  }
}
