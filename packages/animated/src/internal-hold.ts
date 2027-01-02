import { bindHold } from "@osechi/core/authoring";

const tremor = 10;

type HoldGiven = {
  readonly delay: number;
  readonly disabled: () => boolean;
  readonly onPress: () => void;
  readonly onHold: () => void;
};

function swallowTheClickOf(press: PointerEvent, page: Document): void {
  const swallowing = new AbortController();
  const first = { capture: true, signal: swallowing.signal };
  const end = () => swallowing.abort();
  const swallow = (click: MouseEvent) => {
    if ("pointerId" in click && click.pointerId !== press.pointerId) return;
    click.preventDefault();
    click.stopPropagation();
  };
  const endAfterTheClick = (release: PointerEvent) => {
    if (release.pointerId === press.pointerId) setTimeout(end);
  };
  page.addEventListener("click", swallow, first);
  page.addEventListener("pointerdown", end, first);
  page.addEventListener("pointerup", endAfterTheClick, first);
  page.addEventListener("pointercancel", endAfterTheClick, first);
}

export function bindHoldWithinTheElement(element: HTMLElement, given: HoldGiven): () => void {
  const page = element.ownerDocument;
  let stopFollowing = () => {};

  const endWhereItLeaves = (press: PointerEvent) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    const follow = (move: PointerEvent) => {
      if (move.pointerId !== press.pointerId) return;
      const { clientX: x, clientY: y } = move;
      const isInside = x >= left && x <= right && y >= top && y <= bottom;
      if (isInside || Math.hypot(x - press.clientX, y - press.clientY) <= tremor) return;
      stopFollowing();
      unbind();
      unbind = bind();
      swallowTheClickOf(press, page);
    };
    page.addEventListener("pointermove", follow);
    stopFollowing = () => page.removeEventListener("pointermove", follow);
  };

  const bind = () =>
    bindHold(element, {
      delay: given.delay,
      disabled: given.disabled,
      tolerance: Infinity,
      onPress: ({ event }) => {
        given.onPress();
        if ("pointerId" in event) endWhereItLeaves(event);
      },
      onHold: () => {
        stopFollowing();
        given.onHold();
      },
      onEnd: () => stopFollowing(),
    });
  let unbind = bind();

  return () => {
    stopFollowing();
    unbind();
  };
}
