import { getPath, isAtOrUnder, isNestedUnder } from "#/src/internal-paths.ts";
import { isDeepEqual } from "#/src/internal-values.ts";
import { type FormError, type FormErrors, type FormStatus, type RuleResult } from "#/src/types.ts";

export function getStatus(status: Readonly<FormStatus>, path?: string): boolean {
  const keys = Object.keys(status);
  if (path === undefined) return keys.some((key) => status[key]);
  return keys.some((key) => isAtOrUnder(key, path) && status[key]);
}

export function isError(result: RuleResult): result is FormError {
  return result !== undefined && result !== null && result !== false;
}

function isErrorEntry(entry: [string, RuleResult]): entry is [string, FormError] {
  return isError(entry[1]);
}

export function filterErrors(
  errors: Readonly<Record<string, RuleResult>> | null | undefined,
): FormErrors {
  if (typeof errors !== "object" || errors === null) return {};
  return Object.fromEntries(Object.entries(errors).filter(isErrorEntry));
}

export function failureOf(error: RuleResult): FormError {
  return isError(error) ? error : true;
}

function sameStatus(left: Readonly<FormStatus>, right: Readonly<FormStatus>): boolean {
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => Object.hasOwn(right, key) && left[key] === right[key])
  );
}

export function updatedDirty(
  current: FormStatus,
  path: string,
  values: unknown,
  snapshot: unknown,
  clear = false,
): FormStatus {
  const isDirtyAt = (field: string) =>
    !isDeepEqual(getPath(field, values), getPath(field, snapshot));
  const kept = Object.entries(current).flatMap(([field, dirty]): [string, boolean][] => {
    if (isNestedUnder(field, path) || (clear && field === path)) return [];
    return [[field, isNestedUnder(path, field) ? isDirtyAt(field) : dirty]];
  });
  const next = Object.fromEntries(clear ? kept : [...kept, [path, isDirtyAt(path)]]);
  return sameStatus(current, next) ? current : next;
}
