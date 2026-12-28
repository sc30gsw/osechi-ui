const mostTurnsBeforeARest = 10;

export type FloatingTurns = {
  readonly placedWith: (given: readonly unknown[]) => void;
  readonly add: () => void;
  readonly areSpent: () => boolean;
  readonly stop: () => void;
};

export function createFloatingTurns(): FloatingTurns {
  let turns = 0;
  let frame = 0;
  let isPlacing = false;
  let latest: readonly unknown[] = [];
  let resting: readonly unknown[] | undefined;

  const areSpent = () => turns >= mostTurnsBeforeARest;

  const restSoon = () => {
    if (frame !== 0) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!areSpent()) {
        turns = 0;
      } else if (isPlacing) {
        isPlacing = false;
        restSoon();
      } else {
        resting = latest;
      }
    });
  };

  return {
    placedWith: (given) => {
      latest = given;
      isPlacing = true;
      if (resting === undefined || resting.every((value, at) => value === given[at])) return;
      resting = undefined;
      turns = 0;
    },
    add: () => {
      turns += 1;
      restSoon();
    },
    areSpent,
    stop: () => {
      if (frame !== 0) cancelAnimationFrame(frame);
    },
  };
}
