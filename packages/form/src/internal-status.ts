import { isAtOrUnder, isNestedUnder } from "#/src/internal-path-text.ts";
import { getPath } from "#/src/internal-paths.ts";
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

export type DirtyState = { readonly flags: FormStatus; readonly given: ReadonlySet<string> };

export function givenDirty(flags: FormStatus): DirtyState {
  return { flags, given: new Set(Object.keys(flags)) };
}

export function changedDirty(current: DirtyState, flags: FormStatus): DirtyState {
  if (flags === current.flags) return current;
  const given = Object.keys(flags).filter(
    (field) => current.given.has(field) || flags[field] !== current.flags[field],
  );
  return { flags, given: new Set(given) };
}

function differenceOf(values: unknown, snapshot: unknown): (field: string) => boolean {
  return (field) => !isDeepEqual(getPath(field, values), getPath(field, snapshot));
}

export function refreshedDirty(current: DirtyState, values: object, snapshot: object): DirtyState {
  const isDirtyAt = differenceOf(values, snapshot);
  const given = Array.from(current.given);
  const kept = Object.entries(current.flags).map(([field, dirty]): [string, boolean] => [
    field,
    current.given.has(field) ? dirty : isDirtyAt(field),
  ]);
  const added = Array.from(new Set([values, snapshot].flatMap(Object.keys)))
    .filter(
      (key) =>
        !Object.hasOwn(current.flags, key) &&
        !given.some((field) => isNestedUnder(field, key)) &&
        isDirtyAt(key),
    )
    .map((key): [string, boolean] => [key, true]);
  const flags = Object.fromEntries([...kept, ...added]);
  return sameStatus(current.flags, flags) ? current : { flags, given: current.given };
}

export function updatedDirty(
  current: DirtyState,
  path: string,
  values: unknown,
  snapshot: unknown,
  clear = false,
): DirtyState {
  const isDirtyAt = differenceOf(values, snapshot);
  const kept = Object.entries(current.flags).flatMap(([field, dirty]): [string, boolean][] => {
    if (isNestedUnder(field, path) || (clear && field === path)) return [];
    return [[field, isNestedUnder(path, field) ? isDirtyAt(field) : dirty]];
  });
  const flags = Object.fromEntries(clear ? kept : [...kept, [path, isDirtyAt(path)]]);
  const given = Array.from(current.given).filter(
    (field) => !isAtOrUnder(field, path) && !isNestedUnder(path, field),
  );
  return given.length === current.given.size && sameStatus(current.flags, flags)
    ? current
    : { flags, given: new Set(given) };
}
