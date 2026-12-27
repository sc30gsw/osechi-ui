import { thenOrNow } from "#/src/internal-outcome.ts";
import { childOf, isIndexSegment } from "#/src/internal-paths.ts";
import { isContainer } from "#/src/internal-values.ts";
import {
  type FormErrors,
  type StandardSchema,
  type StandardSchemaIssue,
  type StandardSchemaResult,
} from "#/src/types.ts";

function keyOf(issue: StandardSchemaIssue): string {
  return (issue.path ?? [])
    .map((segment) => String(typeof segment === "object" ? segment.key : segment))
    .join(".");
}

function placeIn(container: unknown, segment: string): number | undefined {
  if (!isContainer(container)) return undefined;
  if (Array.isArray(container)) {
    return isIndexSegment(segment) && Number(segment) < container.length
      ? Number(segment)
      : undefined;
  }
  const place = Object.keys(container).indexOf(segment);
  return place === -1 ? undefined : place;
}

function placesOf(path: string, values: unknown): number[] {
  const places: number[] = [];
  let current = values;
  for (const segment of path.split(".")) {
    const place = placeIn(current, segment);
    if (place === undefined) return [...places, Infinity];
    places.push(place);
    current = childOf(current, segment);
  }
  return places;
}

function comparePlaces(left: readonly number[], right: readonly number[]): number {
  for (const [depth, place] of left.entries()) {
    const other = right[depth];
    if (other === undefined) return 1;
    if (place !== other) return place - other;
  }
  return left.length - right.length;
}

function errorsOf(result: StandardSchemaResult, values: unknown): FormErrors {
  const errors = new Map<string, string>();
  for (const issue of result.issues ?? []) {
    const key = keyOf(issue);
    if (!errors.get(key)) errors.set(key, issue.message);
  }
  return Object.fromEntries(
    Array.from(errors, ([path, message]) => ({ path, message, places: placesOf(path, values) }))
      .toSorted((left, right) => comparePlaces(left.places, right.places))
      .map(({ path, message }) => [path, message]),
  );
}

/** Turns a Standard Schema into a validate function, which gives each issue's message under its path joined with dots, the first issue with a message winning for a path. The errors come in the order of the fields in the values, a field before what is inside it. A path the values do not hold comes after the fields beside it. As in any object, a path that is a whole number comes before all others. The function returns a promise unless `options.sync` is `true` and the schema validates synchronously, so with `sync` its type is `FormErrors | Promise<FormErrors>`. */
export function schemaResolver(
  schema: StandardSchema,
  options?: { sync?: false },
): (values: unknown) => Promise<FormErrors>;
export function schemaResolver(
  schema: StandardSchema,
  options?: { sync?: boolean },
): (values: unknown) => FormErrors | Promise<FormErrors>;
export function schemaResolver(
  schema: StandardSchema,
  options?: { sync?: boolean },
): (values: unknown) => FormErrors | Promise<FormErrors> {
  return (values) => {
    const errors = thenOrNow(schema["~standard"].validate(values), (result) =>
      errorsOf(result, values),
    );
    return options?.sync === true ? errors : Promise.resolve(errors);
  };
}
