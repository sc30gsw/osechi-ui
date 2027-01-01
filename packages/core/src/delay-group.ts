import { onCleanup, untrack } from "solid-js";
import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  groupAfterWait,
  type TooltipGroupState,
} from "#/src/tooltip-group-states.ts";

type DelayGroupMember = { readonly close: () => void };

export type DelayGroup = {
  readonly openDelay: () => number;
  readonly closeDelay: () => number;
  readonly isWarm: () => boolean;
  readonly isFirstToHear: (move: MouseEvent) => boolean;
  readonly waits: (member: DelayGroupMember) => void;
  readonly opened: (member: DelayGroupMember, afterItsDelay: boolean) => void;
  readonly closed: (member: DelayGroupMember) => void;
};

export function createDelayGroup(delays: {
  readonly openDelay: number;
  readonly closeDelay: number;
}): DelayGroup {
  let group: TooltipGroupState<DelayGroupMember> = {
    current: undefined,
    waiting: [],
    warm: false,
  };
  let heard: MouseEvent | undefined;
  let resting: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(resting));
  return {
    openDelay: () => untrack(() => delays.openDelay),
    closeDelay: () => untrack(() => delays.closeDelay),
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
}
