import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { useHoverCard } from "#/src/hover-card-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PlacedByPopover } from "#/src/placed-by-popover.ts";
import { usePopover } from "#/src/popover-context.ts";
import { PopoverDropdown } from "#/src/PopoverDropdown.tsx";
import { stableClass } from "#/src/stable-class.ts";

const styles = stylex.create({ root: {}, arrow: {} });

export type HoverCardDropdownProps = ElementProps<"div", typeof styles, PlacedByPopover>;

const defaults = defaultsOf<HoverCardDropdownProps>("HoverCardDropdown")({});

export function HoverCardDropdown(rawProps: HoverCardDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const card = useHoverCard("HoverCard.Dropdown");
  const popover = usePopover("HoverCard.Dropdown");
  const { root } = createParts("HoverCardDropdown", styles, props, {
    keep: ["children"],
    carried: card.carried({ root: "dropdown", arrow: "arrow" }),
    wraps: ["root", "arrow"],
  });
  return (
    <PopoverDropdown
      {...root}
      id={props.id ?? (card.describes() ? `${popover.targetId()}-dropdown` : undefined)}
      role={props.role ?? (card.describes() ? "tooltip" : undefined)}
      w={props.w}
    >
      {props.children}
    </PopoverDropdown>
  );
}

HoverCardDropdown.classes = {
  root: stableClass("HoverCardDropdown", "root"),
  arrow: stableClass("HoverCardDropdown", "arrow"),
};
HoverCardDropdown.extend = extend<HoverCardDropdownProps>;
HoverCardDropdown.withProps = withProps(HoverCardDropdown);
