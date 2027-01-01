import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import type { ComboboxOptionValue } from "#/src/combobox-option-value.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const fontSize = `var(--combobox-option-fz, ${tokens["--osechi-font-size-sm"]})`;
const mouse = "@media (hover: hover)";
const enabled = ":not([data-combobox-disabled])";

const styles = stylex.create({
  root: {
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      "[data-combobox-selected]": tokens["--osechi-color-default"],
      [`${enabled}:hover`]: { default: null, [mouse]: tokens["--osechi-color-default"] },
      [`${enabled}:active`]: tokens["--osechi-color-default"],
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: tokens["--osechi-cursor-type"],
      "[data-combobox-disabled]": "not-allowed",
    },
    display: "flex",
    fontSize,
    gap: "0.75rem",
    lineHeight: 1.43,
    minHeight: `calc(${fontSize} * 18 / 7)`,
    opacity: {
      default: null,
      "[data-combobox-disabled]": statuses.disabledOpacity,
    },
    overflowWrap: "break-word",
    padding: "var(--combobox-option-padding, 0.375rem 0.625rem)",
    transform: {
      default: null,
      [`${enabled}:active`]: shrinks.to98,
    },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "250ms",
    transitionProperty: {
      default: "transform",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
  },
});

export type ComboboxOptionProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Given to `onOptionSubmit` when the option is pressed, or when Enter submits it in a `createCombobox` store. */
    value: ComboboxOptionValue;
    /** Marks the option of the current value, also to assistive technology with `aria-selected`, where the arrow keys start when they open the dropdown. */
    active?: boolean;
    /** The arrow keys pass over a disabled option, and a press on it does nothing. With `createVirtualizedCombobox`, also give `isOptionDisabled`. */
    disabled?: boolean;
    /** Marks the option as the one the keys have selected. The store of `createCombobox` moves this mark by itself; give it with `createVirtualizedCombobox`. */
    selected?: boolean;
  }
>;

const defaults = defaultsOf<ComboboxOptionProps>("ComboboxOption")({});

export function ComboboxOption(rawProps: ComboboxOptionProps) {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Option");
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  createEffect(id, (optionId) => {
    const { store } = combobox;
    return () => {
      if (store.getSelectedOptionId() !== optionId) return;
      store.updateSelectedOptionIndex("selected", { skipIfPending: true });
    };
  });
  const { root } = createParts("ComboboxOption", styles, props, {
    keep: ["active", "children", "disabled", "selected", "value"],
    mod: () => [
      "combobox-option",
      {
        "combobox-active": props.active,
        "combobox-disabled": props.disabled,
        "combobox-selected": props.selected,
      },
    ],
    fallback: {
      "aria-disabled": () => (props.disabled ? "true" : undefined),
      "aria-selected": () => {
        if (props.active === undefined) return undefined;
        return props.active ? "true" : "false";
      },
    },
    carried: combobox.carried({ root: "option" }),
  });
  return (
    <div
      {...root}
      id={id()}
      role="option"
      onClick={(event) => {
        if (props.disabled) {
          event.preventDefault();
          return;
        }
        combobox.submit(props.value, props);
        callHandler(props.onClick, event);
      }}
      onMouseDown={keepsTheFocus(() => props.onMouseDown)}
      onMouseOver={(event) => {
        if (combobox.resetsOnOptionHover()) combobox.store.resetSelectedOption();
        callHandler(props.onMouseOver, event);
      }}
    >
      {props.children}
    </div>
  );
}

ComboboxOption.classes = { root: stableClass("ComboboxOption", "root") };
ComboboxOption.extend = extend<ComboboxOptionProps>;
ComboboxOption.withProps = withProps(ComboboxOption);
