import type { JSX } from "@solidjs/web";
import { createContext, onCleanup, untrack, useContext } from "solid-js";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  restingGroup,
  type TooltipGroupState,
} from "#/src/tooltip-group-states.ts";

/** @public */
export type TooltipGroupProps = {
  /** Milliseconds the pointer rests on a target before its tooltip opens, 0 unless given. The next tooltip does not wait while one is shown or has just closed. It takes the place of the `openDelay` of each `Tooltip` in the group. */
  openDelay?: number;
  /** Milliseconds before a tooltip closes once the pointer has left it, 0 unless given. It takes the place of the `closeDelay` of each `Tooltip` in the group. */
  closeDelay?: number;
  /** The `Tooltip` components that share the delays, at any depth. */
  children?: JSX.Element;
};

type TooltipGroupMember = { readonly close: () => void };

type TooltipGroupValue = {
  readonly openDelay: () => number;
  readonly closeDelay: () => number;
  readonly isWarm: () => boolean;
  readonly opened: (member: TooltipGroupMember) => void;
  readonly closed: (member: TooltipGroupMember) => void;
};

const TooltipGroupContext = createContext<TooltipGroupValue | null>(null);

export function useTooltipGroup(): TooltipGroupValue | null {
  return useContext(TooltipGroupContext);
}

const defaults = defaultsOf<TooltipGroupProps>("TooltipGroup")({ openDelay: 0, closeDelay: 0 });

/** @public */
export function TooltipGroup(rawProps: TooltipGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  let group: TooltipGroupState<TooltipGroupMember> = restingGroup;
  let resting: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(resting));
  const value: TooltipGroupValue = {
    openDelay: () => untrack(() => props.openDelay),
    closeDelay: () => untrack(() => props.closeDelay),
    isWarm: () => group.warm,
    opened: (member) => {
      clearTimeout(resting);
      const taken = groupAfterOpen(group, member);
      group = taken.group;
      taken.closes?.close();
    },
    closed: (member) => {
      const next = groupAfterClose(group, member);
      if (next === group) return;
      group = next;
      clearTimeout(resting);
      resting = setTimeout(() => {
        group = groupAfterRest(group);
      });
    },
  };
  return <TooltipGroupContext value={value}>{props.children}</TooltipGroupContext>;
}

TooltipGroup.extend = extend<TooltipGroupProps>;
TooltipGroup.withProps = withProps(TooltipGroup);
