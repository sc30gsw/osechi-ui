import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import { createDelayGroup, type DelayGroup } from "#/src/delay-group.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type HoverCardGroupProps = {
  /** Milliseconds from the pointer entering a target to its card opening, 0 unless given, in place of each `HoverCard`'s own `openDelay`. There is no wait while another card of the group is open, or as one closes. */
  openDelay?: number;
  /** Milliseconds from the pointer leaving to a card closing, 0 unless given, in place of each `HoverCard`'s own `closeDelay`. */
  closeDelay?: number;
  /** The `HoverCard` components that share the delays, at any depth. One of them is open at a time. */
  children?: JSX.Element;
};

const HoverCardGroupContext = createContext<DelayGroup | null>(null);

export function useHoverCardGroup(): DelayGroup | null {
  return useContext(HoverCardGroupContext);
}

const defaults = defaultsOf<HoverCardGroupProps>("HoverCardGroup")({
  openDelay: 0,
  closeDelay: 0,
});

/** @public */
export function HoverCardGroup(rawProps: HoverCardGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return (
    <HoverCardGroupContext value={createDelayGroup(props)}>{props.children}</HoverCardGroupContext>
  );
}

HoverCardGroup.extend = extend<HoverCardGroupProps>;
HoverCardGroup.withProps = withProps(HoverCardGroup);
