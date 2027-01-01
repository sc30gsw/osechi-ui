import type { JSX } from "@solidjs/web";
import { useHoverCard } from "#/src/hover-card-context.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import {
  PopoverTarget,
  type PopoverTargetChildProps,
  type PopoverTargetProps,
} from "#/src/popover-target.tsx";

/** @public */
export type HoverCardTargetProps = Omit<PopoverTargetProps, "children"> & {
  /** The element that the pointer or the focus opens the card from, or a function that is given its props and spreads them on the element it returns. */
  children: JSX.Element | ((props: PopoverTargetChildProps) => JSX.Element);
};

const defaults = defaultsOf<HoverCardTargetProps>("HoverCardTarget")({});

/** @public */
export function HoverCardTarget(rawProps: HoverCardTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  useHoverCard("HoverCard.Target");
  return <PopoverTarget {...props} />;
}

HoverCardTarget.extend = extend<HoverCardTargetProps>;
HoverCardTarget.withProps = withProps(HoverCardTarget);
