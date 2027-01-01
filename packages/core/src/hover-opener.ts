import { createEffect, onCleanup, untrack } from "solid-js";
import type { DelayGroup } from "#/src/delay-group.ts";
import {
  restingTooltip,
  type TooltipAsk,
  tooltipAfter,
  type TooltipSettings,
  type TooltipState,
} from "#/src/tooltip-states.ts";

type HoverOpenerInput = {
  readonly startsOpen: boolean;
  readonly group: DelayGroup | null;
  readonly openDelay: () => number;
  readonly closeDelay: () => number;
  readonly settings: () => Omit<TooltipSettings, "openDelays" | "closeDelays">;
  readonly turns: (opened: boolean, what: TooltipAsk) => void;
};

type HoverOpener = {
  readonly now: () => TooltipState;
  readonly ask: (what: TooltipAsk, touch?: boolean) => void;
  readonly moved: (touch: boolean, event: MouseEvent) => void;
};

export function createHoverOpener({
  startsOpen,
  group,
  openDelay,
  closeDelay,
  settings,
  turns,
}: HoverOpenerInput): HoverOpener {
  let disposed = false;
  let now: TooltipState = { ...restingTooltip, opened: startsOpen };
  let waiting: ReturnType<typeof setTimeout> | undefined;

  const delayFor = (change: "open" | "close", touch: boolean): number => {
    if (touch) return 0;
    if (group === null) return change === "open" ? openDelay() : closeDelay();
    if (change === "close") return group.closeDelay();
    return group.isWarm() ? 0 : group.openDelay();
  };

  const waitFor = (next: TooltipState, delay: number) => {
    clearTimeout(waiting);
    if (next.waits !== undefined) waiting = setTimeout(() => ask("delay-ends"), delay);
  };

  const member = { close: () => ask("group-moves-on") };

  const land = (next: TooltipState, touch = false, afterItsDelay = false) => {
    const before = now;
    if (next === before) return;
    now = next;
    if (next.waits !== before.waits) {
      waitFor(next, next.waits === undefined ? 0 : delayFor(next.waits, touch));
      if (next.waits === "open") group?.waits(member);
    }
    if (next.opened === before.opened) return;
    if (next.opened) group?.opened(member, afterItsDelay);
    else group?.closed(member);
  };

  const ask = (what: TooltipAsk, touch = false) => {
    if (disposed) return;
    const next = untrack(() =>
      tooltipAfter(what, now, {
        ...settings(),
        openDelays: delayFor("open", touch) > 0,
        closeDelays: delayFor("close", touch) > 0,
      }),
    );
    if (next.opened !== now.opened) turns(next.opened, what);
    untrack(() => land(next, touch, what === "delay-ends"));
  };

  const moved = (touch: boolean, event: MouseEvent) => {
    const { controlled, disabled, opensOnHover } = untrack(settings);
    const hears = opensOnHover && !controlled && !disabled;
    if (hears && group?.isFirstToHear(event) !== false) ask("pointer-moves", touch);
  };

  onCleanup(() => {
    disposed = true;
    clearTimeout(waiting);
    group?.closed(member);
  });
  createEffect(
    () => settings().disabled || settings().controlled,
    (rests, rested) => {
      if (rests === rested) return;
      if (rests && rested !== undefined) land(restingTooltip);
      else if (!rests && now.opened) group?.opened(member, false);
    },
  );

  return { now: () => now, ask, moved };
}
