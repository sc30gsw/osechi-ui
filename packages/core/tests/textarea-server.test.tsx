import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Textarea } from "#/dist/index.js";

const areaIn = (props: Parameters<typeof Textarea>[0]) => {
  const html = renderToString(() => createComponent(Textarea, { "aria-label": "Notes", ...props }));
  return /<textarea[^>]*>[^<]*<\/textarea>/.exec(html)?.[0] ?? html;
};

test.each([["value"], ["defaultValue"], ["children"]])(
  "the server writes the lines of %s inside the textarea",
  (name) => {
    expect(areaIn({ [name]: "one\ntwo" })).toMatch(/>one\ntwo<\/textarea>$/);
  },
);

test("the server writes value inside the textarea when defaultValue is given too, in either order", () => {
  expect(areaIn({ defaultValue: "first", value: "now" })).toMatch(/>now<\/textarea>$/);
  expect(areaIn({ value: "now", defaultValue: "first" })).toMatch(/>now<\/textarea>$/);
});

test("the server's markup of an autosize Textarea already has its rows and its bounds, so nothing moves on hydration", () => {
  const area = areaIn({ autosize: true, minRows: 3, maxRows: 5 });
  expect(area).toContain('rows="3"');
  expect(area).toMatch(
    /style="field-sizing:content;min-height:[^"]*3 \* 1lh[^"]*;max-height:[^"]*5 \* 1lh/,
  );
  expect(areaIn({ minRows: 3 })).not.toMatch(/rows=|style=/);
});
