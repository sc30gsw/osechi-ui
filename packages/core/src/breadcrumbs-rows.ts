import type { JSX } from "@solidjs/web";
import { rendersSomething } from "#/src/renders-something.ts";

const isWhiteSpace = (child: unknown) => typeof child === "string" && child.trim() === "";

export const isCrumb = (child: unknown): boolean => rendersSomething(child) && !isWhiteSpace(child);

const separatorAndBreadcrumb = 2;

export function rowsInTheMarkup(
  crumbs: readonly JSX.Element[],
  root: Element | undefined,
): readonly JSX.Element[] {
  const drawn = [...(root?.children ?? [])].filter(
    (_, index) => index % separatorAndBreadcrumb === 0,
  );
  if (drawn.length === 0) return crumbs;
  const rows: JSX.Element[][] = drawn.map(() => []);
  let row = -1;
  for (const crumb of crumbs) {
    const own = crumb instanceof Node ? drawn.findIndex((part) => part.contains(crumb)) : -1;
    row = own === -1 ? Math.min(row + 1, drawn.length - 1) : own;
    rows[row].push(crumb);
  }
  return rows.map((held) => (held.length === 1 ? held[0] : held));
}
