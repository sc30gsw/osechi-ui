import { isServer, type JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, onCleanup, untrack } from "solid-js";
import type { CardSize, ModalStackContextValue, StackMember } from "#/src/modal-stack-context.ts";

const resized: readonly string[] = ["max-width", "max-height"];

type CardGiven = Pick<StackMember, "id" | "opened"> & {
  readonly staysPut: () => boolean;
};

export type StackedCard = {
  readonly joins: (present: () => boolean) => void;
  readonly covered: () => boolean;
  readonly hidden: () => boolean;
  readonly behind: () => boolean;
  readonly inert: () => boolean;
  readonly amongOthers: () => boolean;
  readonly dims: () => boolean;
  readonly dimFades: () => boolean;
  readonly heldWidth: () => string | undefined;
  readonly style: () => JSX.CSSProperties;
  readonly setContent: (element: HTMLElement) => void;
  readonly setOverlay: (element: HTMLElement) => void;
};

const isResizing = (element: HTMLElement) =>
  element
    .getAnimations()
    .some(
      (animation) =>
        animation instanceof CSSTransition && resized.includes(animation.transitionProperty),
    );

function sizeOf(element: HTMLElement): CardSize {
  return {
    width: element.offsetWidth,
    height: element.offsetHeight,
    innerWidth: element.clientWidth,
  };
}

const sameSize = (one: CardSize | undefined, other: CardSize | undefined) =>
  one?.width === other?.width &&
  one?.height === other?.height &&
  one?.innerWidth === other?.innerWidth;

function leaveTopLayer(element: HTMLElement | undefined): void {
  if (element?.matches(":popover-open") === true) element.hidePopover();
}

export function createStackedCard(
  stack: ModalStackContextValue,
  { id, opened, staysPut }: CardGiven,
): StackedCard {
  const [content, setContent] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [size, setSize] = createSignal<CardSize | undefined>(undefined, { equals: sameSize });
  let overlay: HTMLElement | undefined;

  const depth = createMemo(() => stack.depthOf(id()));
  const covered = () => depth() > 0;
  const behind = createMemo(() => covered() && stack.drawsCards() && !staysPut());
  const amongOthers = createMemo<boolean>((before = false) =>
    opened() ? stack.hasOthers(id()) : before,
  );
  const [held, setHeld] = createSignal<boolean>((before = false) => behind() || before);

  const measure = () =>
    untrack(() => {
      const element = content();
      if (element === undefined || !opened() || covered() || isResizing(element)) return;
      setHeld(false);
      setSize(sizeOf(element));
    });
  createEffect(content, (element) => {
    if (element === undefined) return;
    let frame = 0;
    const resizes = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    resizes.observe(element, { box: "border-box" });
    const ends = (event: TransitionEvent) => {
      if (event.target === element && resized.includes(event.propertyName)) measure();
    };
    element.addEventListener("transitionend", ends);
    element.addEventListener("transitioncancel", ends);
    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      element.removeEventListener("transitionend", ends);
      element.removeEventListener("transitioncancel", ends);
    };
  });
  createEffect(covered, (isCovered, wasCovered) => {
    if (wasCovered === true && !isCovered) measure();
  });
  createEffect(opened, (isOpen, wasOpen) => {
    if (!isOpen || wasOpen !== false || !untrack(() => stack.hasOthers(id()))) return;
    leaveTopLayer(overlay);
    leaveTopLayer(untrack(content));
  });

  return {
    joins: (present) => {
      if (!isServer) onCleanup(stack.add({ id, opened, present, content, size }));
    },
    covered,
    hidden: () => stack.isHidden(id()),
    behind,
    inert: () => {
      const top = stack.top()?.content();
      return covered() && !(top !== undefined && content()?.contains(top) === true);
    },
    amongOthers,
    dims: () => stack.dims(id()),
    dimFades: () => stack.dimFades(id()),
    heldWidth: () => {
      const own = size();
      return held() && own !== undefined ? `${own.innerWidth}px` : undefined;
    },
    style: () => {
      if (!behind()) return {};
      const top = stack.top()?.size();
      return {
        "--modal-stack-depth": String(depth()),
        "--modal-stack-width": top === undefined ? "initial" : `${top.width}px`,
        "--modal-stack-height": top === undefined ? "initial" : `${top.height}px`,
      };
    },
    setContent,
    setOverlay: (element) => {
      overlay = element;
    },
  };
}
