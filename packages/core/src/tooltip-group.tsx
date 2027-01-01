import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import { createDelayGroup, type DelayGroup } from "#/src/delay-group.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type TooltipGroupProps = {
  /** Milliseconds from the pointer entering a target to its tooltip opening, 0 unless given, in place of each `Tooltip`'s own `openDelay`. There is no wait while another tooltip of the group that has no `opened` prop is shown, or as one closes. Give `closeDelay` to cross a gap between two targets without a wait. */
  openDelay?: number;
  /** Milliseconds from the pointer leaving to a tooltip closing, 0 unless given, in place of each `Tooltip`'s own `closeDelay`. */
  closeDelay?: number;
  /** The `Tooltip` components that share the delays, at any depth. */
  children?: JSX.Element;
};

const TooltipGroupContext = createContext<DelayGroup | null>(null);

export function useTooltipGroup(): DelayGroup | null {
  return useContext(TooltipGroupContext);
}

const defaults = defaultsOf<TooltipGroupProps>("TooltipGroup")({ openDelay: 0, closeDelay: 0 });

/** @public */
export function TooltipGroup(rawProps: TooltipGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return (
    <TooltipGroupContext value={createDelayGroup(props)}>{props.children}</TooltipGroupContext>
  );
}

TooltipGroup.extend = extend<TooltipGroupProps>;
TooltipGroup.withProps = withProps(TooltipGroup);
