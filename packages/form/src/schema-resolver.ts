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

function placeIn(container: unknown, segment: string): number {
  if (!isContainer(container)) return Infinity;
  if (Array.isArray(container)) {
    return isIndexSegment(segment) && Number(segment) < container.length
      ? Number(segment)
      : Infinity;
  }
  const place = Object.keys(container).indexOf(segment);
  return place === -1 ? Infinity : place;
}

function placesOf(path: string, values: unknown): number[] {
  const places: number[] = [];
  path.split(".").reduce((container, segment) => {
    places.push(placeIn(container, segment));
    return childOf(container, segment);
  }, values);
  return places;
}

function comparePlaces(left: readonly number[], right: readonly number[]): number {
  for (const [depth, place] of left.entries()) {
    if (place !== right[depth]) return place - (right[depth] ?? -1);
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
