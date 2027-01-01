import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { TableScrollContainer } from "#/dist/index.js";
import { declarationsIn, rootElementOf, valuesOf } from "#/tests/markup.ts";

test("only a native container scrolls its root, for a ScrollArea scrolls its own viewport", () => {
  const overflow = (type?: "native" | "scrollarea") => {
    const root = rootElementOf(
      renderToString(() => <TableScrollContainer minWidth={500} type={type} />),
    );
    return Object.fromEntries(declarationsIn(valuesOf(root, "style")[0]))["--sx-table-overflow"];
  };
  expect([overflow(), overflow("scrollarea"), overflow("native")]).toEqual([
    undefined,
    undefined,
    "auto",
  ]);
});
