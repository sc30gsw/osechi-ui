import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Code } from "#/dist/index.js";

const preAndItsText = /^<pre[^>]*>\n?([^<]*)<\/pre>$/;

function textAParserKeeps(children: string): string | undefined {
  return preAndItsText.exec(
    renderToString(() => createComponent(Code, { block: true, children })),
  )?.[1];
}

test.each(["\n  a\n", "\n", "\n\na", "a\n  b", ""])(
  "an HTML parser keeps the whole text %j of the block the server renders",
  (text) => {
    expect(textAParserKeeps(text)).toBe(text);
  },
);

test("an inline Code from the server holds its text as given", () => {
  expect(renderToString(() => createComponent(Code, { children: "\na" }))).toMatch(
    /^<code[^>]*>\na<\/code>$/,
  );
});
