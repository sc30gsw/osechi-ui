export const isGiven = <Value>(value: Value): value is NonNullable<Value> =>
  value !== undefined && value !== null;
