export const accordionFocusKeys = ["ArrowDown", "ArrowUp", "Home", "End"] as const;

type AccordionFocusKey = (typeof accordionFocusKeys)[number];

type FocusStep = { handled: boolean; to: number };

function isFocusKey(key: string): key is AccordionFocusKey {
  return accordionFocusKeys.some((each) => each === key);
}

function indexes(from: number, to: number): number[] {
  const by = from <= to ? 1 : -1;
  return Array.from({ length: Math.abs(to - from) + 1 }, (_, step) => from + step * by);
}

function walkOf(key: AccordionFocusKey, from: number, count: number, loop: boolean): number[] {
  const last = count - 1;
  if (key === "Home") return indexes(0, last);
  if (key === "End") return indexes(last, 0);
  const forward = key === "ArrowDown";
  const ahead = forward ? indexes(from + 1, last) : indexes(from - 1, 0);
  const around = forward ? indexes(0, last) : indexes(last, 0);
  return [...(from === (forward ? last : 0) ? [] : ahead), ...(loop ? around : [])];
}

export function focusStep(
  disabled: readonly boolean[],
  from: number,
  key: string,
  loop: boolean,
): FocusStep {
  if (!isFocusKey(key) || disabled.length === 0) return { handled: false, to: from };
  const to = walkOf(key, from, disabled.length, loop).find((index) => disabled[index] === false);
  return { handled: true, to: to ?? from };
}
