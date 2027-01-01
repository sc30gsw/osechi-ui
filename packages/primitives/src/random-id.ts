/**
 * A new id at each call, such as the key of a row that the user adds. The server and the browser get
 * different ones, so give an element of a page that the server renders the id of `createUniqueId`.
 *
 * ```ts
 * randomId(); // "osechi-d7h137oav"
 * randomId("row-"); // "row-1q2j3j4j5"
 * ```
 */
export function randomId(prefix = "osechi-"): string {
  return `${prefix}${Math.random().toString(36).slice(2, 11)}`;
}
