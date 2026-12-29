type Grid = { readonly side: number; readonly dark: Uint8Array };

const finderShape = [1, 1, 3, 1, 1] as const;

function runsAlong(dark: Uint8Array, start: number, stride: number, side: number): number[] {
  const runs = [0];
  let current = 0;
  for (let at = 0; at < side; at += 1) {
    const module = dark[start + at * stride];
    if (module !== current) {
      runs.push(0);
      current = module;
    }
    runs[runs.length - 1] += 1;
  }
  if (current === 1) runs.push(0);
  return runs;
}

function longRuns(runs: readonly number[]): number {
  return runs.reduce((sum, run) => sum + (run >= 5 ? run - 2 : 0), 0);
}

function finderLikePatterns(runs: readonly number[], lightOutside: number): number {
  const last = runs.length - 1;
  const lightAt = (index: number) =>
    runs[index] + (index === 0 || index === last ? lightOutside : 0);
  let found = 0;
  for (let first = 1; first + finderShape.length <= last; first += 2) {
    const unit = runs[first];
    if (!finderShape.every((width, offset) => runs[first + offset] === width * unit)) continue;
    const before = lightAt(first - 1);
    const after = lightAt(first + finderShape.length);
    if (before >= 4 * unit && after >= unit) found += 1;
    if (after >= 4 * unit && before >= unit) found += 1;
  }
  return found * 40;
}

function linePenalty(dark: Uint8Array, side: number): number {
  let penalty = 0;
  for (let line = 0; line < side; line += 1) {
    for (const runs of [runsAlong(dark, line * side, 1, side), runsAlong(dark, line, side, side)]) {
      penalty += longRuns(runs) + finderLikePatterns(runs, side);
    }
  }
  return penalty;
}

function squarePenalty(dark: Uint8Array, side: number): number {
  let squares = 0;
  for (let position = 0; position < side * (side - 1); position += 1) {
    if (position % side === side - 1) continue;
    const total =
      dark[position] + dark[position + 1] + dark[position + side] + dark[position + side + 1];
    if (total === 0 || total === 4) squares += 1;
  }
  return squares * 3;
}

function balancePenalty(dark: Uint8Array): number {
  const count = dark.reduce((sum, module) => sum + module, 0);
  const stepsFromHalf = Math.abs(count * 20 - dark.length * 10) / dark.length;
  return Math.max(0, Math.ceil(stepsFromHalf) - 1) * 10;
}

export function maskPenalty({ dark, side }: Grid): number {
  return linePenalty(dark, side) + squarePenalty(dark, side) + balancePenalty(dark);
}
