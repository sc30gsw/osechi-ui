export type Steps = {
  readonly active: number;
  readonly count: number | undefined;
  readonly reverseActive: boolean | undefined;
};

export type Step = {
  readonly active: boolean;
  readonly lineActive: boolean;
  readonly current: boolean;
  readonly first: boolean;
  readonly last: boolean;
};

export function stepAt(index: number, { active, count, reverseActive }: Steps): Step {
  const last = count !== undefined && index === count - 1;
  const first = index === 0;
  if (reverseActive) {
    const fromTheEnd = count === undefined ? Number.POSITIVE_INFINITY : count - index - 1;
    const reached = active >= fromTheEnd;
    return {
      active: reached,
      lineActive: reached,
      current: active >= 0 && active === fromTheEnd,
      first,
      last,
    };
  }
  return {
    active: active >= index,
    lineActive: active - 1 >= index,
    current: active === index,
    first,
    last,
  };
}
