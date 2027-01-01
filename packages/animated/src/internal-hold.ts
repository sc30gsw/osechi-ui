import { bindHold } from "@osechi/core/authoring";

type HoldGiven = {
  readonly delay: number;
  readonly disabled: () => boolean;
  readonly onPress: () => void;
  readonly onHold: () => void;
};

export type Hold = {
  readonly release: () => void;
  readonly isTheClickOfAPressThatLeft: (click: MouseEvent) => boolean;
};

export function bindHoldWithinTheElement(element: HTMLElement, given: HoldGiven): Hold {
  const page = element.ownerDocument;
  let hasLeft = false;
  let forgetThePress = () => {};

  const endWhereItLeaves = (press: PointerEvent) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    const follow = (move: PointerEvent) => {
      if (move.pointerId !== press.pointerId) return;
      const { clientX: x, clientY: y } = move;
      if (x >= left && x <= right && y >= top && y <= bottom) return;
      hasLeft = true;
      forgetThePress();
      unbind();
      unbind = bind();
    };
    page.addEventListener("pointermove", follow);
    forgetThePress = () => page.removeEventListener("pointermove", follow);
  };

  const bind = () =>
    bindHold(element, {
      delay: given.delay,
      disabled: given.disabled,
      tolerance: Infinity,
      onPress: ({ event }) => {
        hasLeft = false;
        given.onPress();
        if ("pointerId" in event) endWhereItLeaves(event);
      },
      onHold: () => given.onHold(),
      onEnd: () => forgetThePress(),
    });
  let unbind = bind();

  return {
    release: () => {
      forgetThePress();
      unbind();
    },
    isTheClickOfAPressThatLeft: (click) => hasLeft && click.detail > 0,
  };
}
