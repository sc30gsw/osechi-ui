import type { JSX } from "@solidjs/web";
import { createMemo, Show } from "solid-js";
import type { WithDefaults } from "#/src/defaults.ts";
import { carrierOf, defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import type { StylesApiProps } from "#/src/part-props.ts";
import { createPopoverBase, popoverDefaults, type PopoverOwnProps } from "#/src/popover-base.ts";
import { PopoverContext, type PopoverPart } from "#/src/popover-context.ts";
import { PopoverGroup, PopoverGroupContext } from "#/src/popover-group.tsx";
import { PopoverOverlay } from "#/src/popover-overlay.tsx";
import { PopoverTarget } from "#/src/popover-target.tsx";
import { PopoverDropdown } from "#/src/PopoverDropdown.tsx";
import { PopoverScrollArea } from "#/src/PopoverScrollArea.tsx";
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

type LoadedPopoverProps = WithDefaults<PopoverProps, typeof popoverDefaults>;

function Provided(props: LoadedPopoverProps): JSX.Element {
  const theme = useTheme();
  const base = createPopoverBase(props);
  return (
    <PopoverContext
      value={{ ...base, carried: carrierOf("Popover", props, theme, { passesUnstyled: true }) }}
    >
      <PopoverGroupContext value={null}>{props.children}</PopoverGroupContext>
      <PopoverOverlay />
    </PopoverContext>
  );
}

function everyOptionOf(props: LoadedPopoverProps): readonly unknown[] {
  const names = Object.keys(props) as (keyof LoadedPopoverProps)[];
  return names.filter((name) => name !== "children").map((name) => props[name]);
}

/** @public */
export function Popover(rawProps: PopoverProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const optionsOnceLoaded = createMemo<readonly unknown[]>(
    (loaded) => loaded ?? everyOptionOf(props),
  );
  return (
    <Show when={optionsOnceLoaded()}>
      <Provided {...props} />
    </Show>
  );
}

Popover.Target = PopoverTarget;
Popover.Dropdown = PopoverDropdown;
Popover.Group = PopoverGroup;
Popover.ScrollArea = PopoverScrollArea;
Popover.classes = {
  dropdown: stableClass("Popover", "dropdown"),
  arrow: stableClass("Popover", "arrow"),
  overlay: stableClass("Popover", "overlay"),
};
Popover.extend = extend<PopoverProps>;
Popover.withProps = withProps(Popover);
