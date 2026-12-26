import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { callHandler } from "#/src/call-handler.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import { comboboxLength } from "#/src/combobox-sizes.ts";
import { comboboxDropdownVariables } from "#/src/ComboboxDropdown.variables.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { PlacedByPopover } from "#/src/placed-by-popover.ts";
import { PopoverDropdown } from "#/src/PopoverDropdown.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const ours = '[role="presentation"]';
const heldInTheViewport = '[data-floating-height="viewport"]';

const styles = stylex.create({
  root: {
    "--combobox-floating-options-max-height":
      "calc(var(--combobox-floating-max-height, 100vh) - var(--combobox-padding) * 2)",
    "--combobox-option-fz": tokens["--osechi-font-size-sm"],
    "--combobox-option-padding": "0.375rem 0.625rem",
    "--combobox-padding": "0.375rem",
    borderRadius: {
      default: null,
      [ours]: `var(--popover-radius, var(${defaultRadius.property}, min(2rem, calc(${tokens["--osechi-radius-2xl"]} + 0.375rem))))`,
    },
    fontFamily: tokens["--osechi-font-family"],
    maxHeight: {
      default: null,
      [heldInTheViewport]: "var(--combobox-floating-max-height, none)",
    },
    overflow: { default: null, [heldInTheViewport]: "hidden" },
    padding: { default: null, [ours]: "var(--combobox-padding)" },
  },
  arrow: {},
});

export type ComboboxDropdownProps = ElementProps<
  "div",
  typeof styles,
  PlacedByPopover & {
    /** Hides the open dropdown, for example while it has nothing to show. */
    hidden?: boolean;
  }
>;

const defaults = defaultsOf<ComboboxDropdownProps>(comboboxDropdownVariables)({});

export function ComboboxDropdown(rawProps: ComboboxDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const combobox = useCombobox("Combobox.Dropdown");
  const { root } = createParts(comboboxDropdownVariables, styles, props, {
    keep: ["children", "hidden", "w"],
    variables: {
      "combobox-option-fz": combobox.size,
      "combobox-option-padding": () => comboboxLength(combobox.size(), "optionPadding"),
      "combobox-padding": combobox.dropdownPadding,
    },
    mod: () => ({ floatingHeight: combobox.floatingHeight(), hidden: props.hidden }),
    hiddenByStyle: () => props.hidden === true,
    carried: combobox.carried({ root: "dropdown" }),
    wraps: ["root", "arrow"],
  });
  return (
    <PopoverDropdown
      {...root}
      role="presentation"
      w={props.w}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        if (event.key === "Escape") combobox.heardEscapeInTheDropdown();
      }}
    >
      {props.children}
    </PopoverDropdown>
  );
}

ComboboxDropdown.classes = {
  root: stableClass("ComboboxDropdown", "root"),
  arrow: stableClass("ComboboxDropdown", "arrow"),
};
ComboboxDropdown.extend = extend<ComboboxDropdownProps>;
ComboboxDropdown.withProps = withProps(ComboboxDropdown);
