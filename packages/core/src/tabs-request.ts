export function reachesTheApp<Value>(
  selected: Value | null,
  allowTabDeactivation: boolean,
): boolean {
  return selected !== null || allowTabDeactivation;
}

export function requestOfAKeyThatStays<Value>(
  tab: Value,
  selected: Value | null,
  key: string,
  allowTabDeactivation: boolean,
): Value | null {
  const deselects = allowTabDeactivation && tab === selected && key !== "Home" && key !== "End";
  return deselects ? null : tab;
}
