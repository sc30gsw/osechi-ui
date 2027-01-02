import { createEffect, onCleanup, untrack } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";
import { sideOf } from "#/src/floating-position.ts";
import { isOver, keepsTheTooltip } from "#/src/tooltip-reach.ts";

type HoverInput = {
  readonly floating: Floating;
  readonly shown: () => boolean;
  readonly interactive: () => boolean;
  readonly holdsOnThePanel: () => boolean;
  readonly leavesThePanelToTheFocus: boolean;
  readonly heedsTouch: () => boolean;
  readonly closesSoon: () => boolean;
  readonly entered: (touch: boolean) => void;
  readonly moved: (touch: boolean, event: MouseEvent) => void;
  readonly left: (touch: boolean) => void;
};

export function createTooltipHover({
  floating,
  shown,
  interactive,
  holdsOnThePanel,
  leavesThePanelToTheFocus,
  heedsTouch,
  closesSoon,
  entered,
  moved,
  left,
}: HoverInput): void {
  let touches = false;
  let holds = false;
  let following: AbortController | undefined;

  const stopFollowing = () => {
    following?.abort();
    following = undefined;
  };
  onCleanup(stopFollowing);

  const isIgnored = () => touches && !untrack(heedsTouch);

  const noticePointer = ({ pointerType }: PointerEvent) => {
    touches = pointerType === "touch";
  };

  const heardBy = (tell: (touch: boolean, event: MouseEvent) => void) => (event: MouseEvent) => {
    stopFollowing();
    if (isIgnored()) return;
    holds = true;
    tell(touches, event);
  };

  const leave = () => {
    stopFollowing();
    holds = false;
    left(touches);
  };

  const staysOpenAt = ({ clientX, clientY }: MouseEvent) =>
    untrack(() => {
      const [target, panel] = [floating.target(), floating.dropdown()];
      if (!shown() || target === undefined || panel === undefined) return false;
      const [point, over] = [{ x: clientX, y: clientY }, panel.getBoundingClientRect()];
      if (!interactive()) return holdsOnThePanel() && isOver(point, over);
      return keepsTheTooltip(
        point,
        target.getBoundingClientRect(),
        over,
        sideOf(floating.position()),
      );
    });

  const followFrom = (event: MouseEvent) => {
    if (!staysOpenAt(event)) {
      leave();
      return;
    }
    if (following !== undefined) return;
    following = new AbortController();
    const { signal } = following;
    const page = document;
    page.addEventListener("mousemove", followFrom, { signal });
    page.documentElement.addEventListener("mouseleave", leave, { signal });
  };

  createEffect(floating.target, (target) => {
    holds = false;
    if (target === undefined) return;
    const heard = new AbortController();
    const { signal } = heard;
    target.addEventListener("pointerenter", noticePointer, { signal });
    target.addEventListener("pointerdown", noticePointer, { signal });
    target.addEventListener("mouseenter", heardBy(entered), { signal });
    target.addEventListener("mousemove", heardBy(moved), { signal });
    target.addEventListener("pointerleave", noticePointer, { signal });
    target.addEventListener(
      "mouseleave",
      (event) => {
        if (holds || !isIgnored()) followFrom(event);
      },
      { signal },
    );
    return () => heard.abort();
  });

  createEffect(floating.dropdown, (panel) => {
    if (panel === undefined) return;
    const heard = new AbortController();
    const { signal } = heard;
    const holdFrom = (event: MouseEvent) => {
      if (!untrack(holdsOnThePanel)) return;
      holds = true;
      entered(touches);
      followFrom(event);
    };
    const isTheFocusOnes = () =>
      leavesThePanelToTheFocus &&
      [untrack(floating.target), panel].some((part) => part?.contains(document.activeElement));
    panel.addEventListener("pointerenter", noticePointer, { signal });
    panel.addEventListener(
      "mouseenter",
      (event) => {
        if (closesSoon() || (untrack(shown) && !isIgnored() && !isTheFocusOnes())) holdFrom(event);
      },
      { signal },
    );
    panel.addEventListener("mousedown", holdFrom, { signal });
    return () => heard.abort();
  });
}
