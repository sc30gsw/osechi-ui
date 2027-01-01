/**
 * The number of the list that is nearest to `value`, the first of two that are as near, and `value` when the list is empty.
 *
 * @public
 */
export function findClosestNumber(value: number, numbers: readonly number[]): number {
  const [first = value, ...rest] = numbers;
  return rest.reduce(
    (nearest, each) => (Math.abs(each - value) < Math.abs(nearest - value) ? each : nearest),
    first,
  );
}
