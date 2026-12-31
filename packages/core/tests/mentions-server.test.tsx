import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Mentions } from "#/dist/index.js";

const comment = () => (
  <Mentions name="comment" label="Comment" defaultValue="Hey @[Walter White](walter)">
    <Mentions.Mention data={[{ id: "walter", display: "Walter White" }]} />
  </Mentions>
);

test("the server renders the text with its mentions, and the value in the hidden input", () => {
  const html = renderToString(comment);
  expect(/<textarea[^>]*>([^<]*)<\/textarea>/.exec(html)?.[1]).toBe("Hey Walter White");
  expect(/<input[^>]*type="hidden"[^>]*value="([^"]*)"/.exec(html)?.[1]).toBe(
    "Hey @[Walter White](walter)",
  );
  expect(/osechi-Mentions-highlight[" ][^>]*>(?:<!--[^>]*-->)?([^<]*)/.exec(html)?.[1]).toBe(
    "Walter White",
  );
});
