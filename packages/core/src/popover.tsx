import type { JSX } from "@solidjs/web";
import { carrierOf, defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import { createPopoverBase, popoverDefaults, type PopoverOwnProps } from "#/src/popover-base.ts";
import { PopoverContext, type PopoverPart } from "#/src/popover-context.ts";
import { PopoverOverlay } from "#/src/popover-overlay.tsx";
import { PopoverTarget } from "#/src/popover-target.tsx";
import { PopoverDropdown } from "#/src/PopoverDropdown.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

/** @public */
export type PopoverProps = PopoverOwnProps &
  Omit<
    StylesApiProps<{ readonly [Part in PopoverPart]: unknown }, PopoverOwnProps>,
    "mod" | "size"
  > & {
    /** `Popover.Target` and `Popover.Dropdown`. */
    children?: JSX.Element;
  };

const defaults = defaultsOf<PopoverProps>("Popover")(popoverDefaults);

/** @public */
export function Popover(rawProps: PopoverProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const base = createPopoverBase(props);
  return (
    <PopoverContext
      value={{ ...base, carried: carrierOf("Popover", props, theme, { passesUnstyled: true }) }}
    >
      {props.children}
      <PopoverOverlay />
    </PopoverContext>
  );
}

Popover.Target = PopoverTarget;
Popover.Dropdown = PopoverDropdown;
Popover.classes = {
  dropdown: stableClass("Popover", "dropdown"),
  arrow: stableClass("Popover", "arrow"),
  overlay: stableClass("Popover", "overlay"),
};
Popover.extend = extend<PopoverProps>;
Popover.withProps = withProps(Popover);
