import type { JSX } from "@solidjs/web";
import { rendersSomething } from "#/src/renders-something.ts";

export type Row = { readonly key: unknown; readonly content: JSX.Element };

const isWhiteSpace = (child: unknown) => typeof child === "string" && child.trim() === "";

const isCrumb = (child: unknown): boolean => rendersSomething(child) && !isWhiteSpace(child);

const isTextOf = (node: Node | undefined, crumb: unknown): node is Text =>
  node instanceof Text &&
  (typeof crumb === "string" || typeof crumb === "number") &&
  node.data === `${crumb}`;

const parts =
  ":scope > [data-breadcrumb], :scope > [data-breadcrumbs-line] > [data-breadcrumbs-item] > [data-breadcrumb]";

export function createRows(root: () => Element | undefined) {
  const partOf = new Map<unknown, Element>();

  const separated = (crumbs: readonly JSX.Element[]): readonly Row[] =>
    crumbs.map((crumb) => ({ key: partOf.get(crumb) ?? crumb, content: crumb }));

  const inTheMarkup = (crumbs: readonly JSX.Element[]): readonly Row[] => {
    const drawnParts = [...(root()?.querySelectorAll(parts) ?? [])];
    if (drawnParts.length === 0) return separated(crumbs);
    partOf.clear();
    const drawn = drawnParts.flatMap((part, row) =>
      [...part.childNodes].map((node) => ({ node, row })),
    );
    const rows = drawnParts.map((key) => ({ key, content: [] as JSX.Element[] }));
    let row = 0;
    let next = 0;
    for (const crumb of crumbs) {
      const own = drawn.findIndex(
        ({ node }, index) =>
          index >= next &&
          (crumb instanceof Node ? node === crumb : node instanceof Text && isCrumb(node.data)),
      );
      if (own !== -1) {
        row = drawn[own].row;
        next = own + 1;
      }
      const { key, content } = rows[row];
      const node = drawn[own]?.node;
      if (content.length === 0) partOf.set(crumb, key);
      content.push(isTextOf(node, crumb) ? node : crumb);
    }
    return rows;
  };

  return (children: readonly JSX.Element[], isHeld: boolean) =>
    (isHeld ? inTheMarkup : separated)(children.filter(isCrumb));
}
