import type { JSX } from "@solidjs/web";
import { createContext, onCleanup, untrack, useContext } from "solid-js";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";
import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  groupAfterWait,
  type TooltipGroupState,
} from "#/src/tooltip-group-states.ts";

/** @public */
export type TooltipGroupProps = {
  /** Milliseconds from the pointer entering a target to its tooltip opening, 0 unless given, in place of each `Tooltip`'s own `openDelay`. There is no wait while another tooltip of the group that has no `opened` prop is shown, or as one closes. Give `closeDelay` to cross a gap between two targets without a wait. */
  openDelay?: number;
  /** Milliseconds from the pointer leaving to a tooltip closing, 0 unless given, in place of each `Tooltip`'s own `closeDelay`. */
  closeDelay?: number;
  /** The `Tooltip` components that share the delays, at any depth. */
  children?: JSX.Element;
};

type TooltipGroupMember = { readonly close: () => void };

type TooltipGroupValue = {
  readonly openDelay: () => number;
  readonly closeDelay: () => number;
  readonly isWarm: () => boolean;
  readonly isFirstToHear: (move: MouseEvent) => boolean;
  readonly waits: (member: TooltipGroupMember) => void;
  readonly opened: (member: TooltipGroupMember, afterItsDelay: boolean) => void;
  readonly closed: (member: TooltipGroupMember) => void;
};

const TooltipGroupContext = createContext<TooltipGroupValue | null>(null);

export function useTooltipGroup(): TooltipGroupValue | null {
  return useContext(TooltipGroupContext);
}

const defaults = defaultsWithoutLook<TooltipGroupProps>("TooltipGroup")({
  openDelay: 0,
  closeDelay: 0,
});

/** @public */
export function TooltipGroup(rawProps: TooltipGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  let group: TooltipGroupState<TooltipGroupMember> = {
    current: undefined,
    waiting: [],
    warm: false,
  };
  let heard: MouseEvent | undefined;
  let resting: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(resting));
  const value: TooltipGroupValue = {
    openDelay: () => untrack(() => props.openDelay),
    closeDelay: () => untrack(() => props.closeDelay),
    isWarm: () => group.warm,
    isFirstToHear: (move) => {
      const isFirst = heard !== move;
      heard = move;
      return isFirst;
    },
    waits: (member) => {
      group = groupAfterWait(group, member);
    },
    opened: (member, afterItsDelay) => {
      clearTimeout(resting);
      const taken = groupAfterOpen(group, member, afterItsDelay);
      group = taken.group;
      for (const other of taken.closes) other.close();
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
