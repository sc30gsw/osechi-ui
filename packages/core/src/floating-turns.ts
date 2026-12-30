import type { Flipping, Rect, Size } from "#/src/floating-placement.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";

const mostTurns = 10;

type Placing = {
  readonly wanted: FloatingPosition;
  readonly flip: Flipping | undefined;
  readonly side: FloatingPosition | undefined;
  readonly anchor: Rect;
  readonly viewport: Rect;
  readonly size: Size;
};

export type FloatingTurns = {
  readonly areSpentFor: (placing: Placing) => boolean;
  readonly add: () => void;
  readonly stop: () => void;
};

export function createFloatingTurns(): FloatingTurns {
  let turns = 0;
  let frame = 0;
  let isPlacing = false;
  let isAtRest = false;
  let mayStartAgain = true;
  let asked: FloatingPosition | undefined;
  let startedFrom = "";
  let latestSize = "";

  const restSoon = () => {
    isPlacing = true;
    if (frame !== 0) return;
    const drawn = () => {
      mayStartAgain = true;
      isAtRest = !isPlacing;
      isPlacing = false;
      frame = isAtRest ? 0 : requestAnimationFrame(drawn);
    };
    frame = requestAnimationFrame(drawn);
  };

  return {
    areSpentFor: ({ wanted, flip, side, anchor, viewport, size }) => {
      if (wanted !== side) asked = wanted;
      const from = JSON.stringify([asked, flip, anchor, viewport]);
      const sized = JSON.stringify(size);
      if ((from !== startedFrom && mayStartAgain) || (isAtRest && sized !== latestSize)) {
        turns = 0;
        startedFrom = from;
        mayStartAgain = false;
      }
      isAtRest = false;
      latestSize = sized;
      restSoon();
      return turns >= mostTurns;
    },
    add: () => {
      turns += 1;
    },
    stop: () => {
      if (frame !== 0) cancelAnimationFrame(frame);
    },
  };
}
