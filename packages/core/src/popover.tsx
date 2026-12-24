import type { JSX } from "@solidjs/web";
import { createMemo, Show } from "solid-js";
import type { WithDefaults } from "#/src/defaults.ts";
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

function Provided(props: WithDefaults<PopoverProps, typeof popoverDefaults>): JSX.Element {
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

const readAtMount = [
  ...(Object.keys(popoverDefaults) as (keyof typeof popoverDefaults)[]),
  "opened",
  "defaultOpened",
  "middlewares",
  "transitionProps",
  "radius",
  "shadow",
  "id",
] as const satisfies readonly (keyof PopoverOwnProps)[];

/** @public */
export function Popover(rawProps: PopoverProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const loaded = createMemo(() => {
    const read = readAtMount.map((name) => props[name]);
    return read.length > 0;
  });
  // The SDK reads its options untracked as a part mounts, and Solid refuses that read of an option that is still loading.
  return (
    <Show when={loaded()}>
      <Provided {...props} />
    </Show>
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
