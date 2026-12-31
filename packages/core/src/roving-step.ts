type RovingLayout = { vertical: boolean; rightToLeft: boolean; loop: boolean };

type Claims = "exceptPlainMoves" | "everyMove";

export type RovingStep = { handled: false } | { handled: true; to: number };

export function movementKeys({ vertical, rightToLeft }: Omit<RovingLayout, "loop">): string[] {
  const horizontal = rightToLeft ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
  return [...(vertical ? ["ArrowDown", "ArrowUp"] : horizontal), "Home", "End"];
}

function walkOf(key: string, from: number, count: number, layout: RovingLayout) {
  const [forward, backward] = movementKeys(layout);
  const all = Array.from({ length: count }, (_, walked) => walked);
  if (key === "Home") return all;
  if (key === "End") return all.toReversed();
  if (key !== forward && key !== backward) return undefined;
  const by = key === forward ? 1 : -1;
  return all.map((walked) => {
    const reached = from + by * (walked + 1);
    return layout.loop ? (reached + count) % count : reached;
  });
}

export function stepPastDisabled(
  disabled: readonly boolean[],
  from: number,
  key: string,
  layout: RovingLayout,
  claims: Claims,
): RovingStep {
  const walk = walkOf(key, from, disabled.length, layout);
  if (walk === undefined) return { handled: false };
  const [first] = walk;
  const plainMove = first !== from && disabled[first] === false;
  if (disabled.length === 0 || (claims === "exceptPlainMoves" && plainMove))
    return { handled: false };
  return { handled: true, to: walk.find((index) => disabled[index] === false) ?? from };
}
