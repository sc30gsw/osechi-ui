const startsARow = (left: number, previous: number | undefined) =>
  previous === undefined || left <= previous;

export function sizesOfRows(lefts: readonly number[]): number[] {
  const starts = lefts.flatMap((left, index) =>
    startsARow(left, lefts[index - 1]) ? [index] : [],
  );
  return starts.map((start, row) => (starts[row + 1] ?? lefts.length) - start);
}
