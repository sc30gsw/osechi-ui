import { createEffect, onCleanup, untrack } from "solid-js";
import type { Floating } from "#/src/create-floating.ts";
import { sideOf } from "#/src/floating-position.ts";
import { keepsTheTooltip } from "#/src/tooltip-reach.ts";

type HoverInput = {
  readonly floating: Floating;
  readonly shown: () => boolean;
  readonly interactive: () => boolean;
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
  heedsTouch,
  closesSoon,
  entered,
  moved,
  left,
}: HoverInput): void {
  let touches = false;
  let holds: boolean | undefined;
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
      if (!shown() || !interactive() || target === undefined || panel === undefined) return false;
      return keepsTheTooltip(
        { x: clientX, y: clientY },
        target.getBoundingClientRect(),
        panel.getBoundingClientRect(),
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
    const page = document;
    page.addEventListener("mousemove", followFrom, following);
    page.documentElement.addEventListener("mouseleave", leave, following);
  };

  createEffect(floating.target, (target) => {
    holds = false;
    if (target === undefined) return;
    const heard = new AbortController();
    target.addEventListener("pointerenter", noticePointer, heard);
    target.addEventListener("pointerdown", noticePointer, heard);
    target.addEventListener("mouseenter", heardBy(entered), heard);
    target.addEventListener("mousemove", heardBy(moved), heard);
    target.addEventListener("pointerleave", noticePointer, heard);
    target.addEventListener(
      "mouseleave",
      (event) => {
        if (holds || !isIgnored()) followFrom(event);
      },
      heard,
    );
    return () => heard.abort();
  });

  createEffect(floating.dropdown, (panel) => {
    if (panel === undefined) return;
    const holdFrom = (event: MouseEvent) => {
      if (!untrack(interactive)) return;
      holds = true;
      entered(touches);
      followFrom(event);
    };
    const hasTheFocus = () =>
      [untrack(floating.target), panel].some((part) => part?.contains(document.activeElement));
    panel.addEventListener("pointerenter", noticePointer);
    panel.addEventListener("mouseenter", (event) => {
      if (closesSoon() || (untrack(shown) && !isIgnored() && !hasTheFocus())) holdFrom(event);
    });
    panel.addEventListener("mousedown", holdFrom);
  });
}
