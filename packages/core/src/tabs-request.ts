export function reachesTheApp<Value>(
  selected: Value | null,
  allowTabDeactivation: boolean,
): boolean {
  return selected !== null || allowTabDeactivation;
}
