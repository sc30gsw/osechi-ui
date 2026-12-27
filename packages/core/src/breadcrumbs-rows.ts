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
  const content = drawn.flatMap((part, row) => [...part.childNodes].map((node) => ({ node, row })));
  const rows: JSX.Element[][] = drawn.map(() => []);
  let row = 0;
  let next = 0;
  for (const crumb of crumbs) {
    const own = content.findIndex(
      ({ node }, index) =>
        index >= next &&
        (crumb instanceof Node ? node === crumb : node instanceof Text && isCrumb(node.data)),
    );
    if (own !== -1) {
      row = content[own].row;
      next = own + 1;
    }
    rows[row].push(crumb);
  }
  return rows.map((held) => (held.length === 1 ? held[0] : held));
}
