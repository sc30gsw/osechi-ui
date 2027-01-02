import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import {
  groupAfterLeave,
  groupAfterOpen,
  type PopoverGroupState,
} from "#/src/popover-group-states.ts";

/** @public */
export type PopoverGroupProps = {
  /** The `Popover` components of which one is open at a time, at any depth. A `Popover` inside another one's children is not of the group. */
  children?: JSX.Element;
};

type PopoverGroupMember = { readonly close: () => void };

type PopoverGroupValue = {
  readonly opened: (member: PopoverGroupMember) => void;
  readonly left: (member: PopoverGroupMember) => void;
};

export const PopoverGroupContext = createContext<PopoverGroupValue | null>(null);

export function usePopoverGroup(): PopoverGroupValue | null {
  return useContext(PopoverGroupContext);
}

const defaults = defaultsOf<PopoverGroupProps>("PopoverGroup")({});

/** @public */
export function PopoverGroup(rawProps: PopoverGroupProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  let group: PopoverGroupState<PopoverGroupMember> = { current: undefined };
  const value: PopoverGroupValue = {
    opened: (member) => {
      const taken = groupAfterOpen(group, member);
      group = taken.group;
      taken.closes?.close();
    },
    left: (member) => {
      group = groupAfterLeave(group, member);
    },
  };
  return <PopoverGroupContext value={value}>{props.children}</PopoverGroupContext>;
}

PopoverGroup.extend = extend<PopoverGroupProps>;
PopoverGroup.withProps = withProps(PopoverGroup);
