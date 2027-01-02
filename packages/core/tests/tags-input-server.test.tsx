import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createTagsInput, TagsInput } from "#/dist/index.js";

const sentIn = (html: string) => /<input[^>]*type="hidden"[^>]*value="([^"]*)"/.exec(html)?.[1];
const removable = (html: string) =>
  [...html.matchAll(/aria-label="Remove ([^"]*)"/g)].map(([, label]) => label);

test("the server renders a pill for each tag and the tags in the hidden input", () => {
  const html = renderToString(() => (
    <TagsInput name="labels" label="Labels" defaultValue={["Quick", "Winter"]} data={["Soup"]} />
  ));
  expect([removable(html), sentIn(html)]).toEqual([["Quick", "Winter"], "Quick,Winter"]);
});

test("the server renders the tags and the text of a store", () => {
  const html = renderToString(() => {
    const store = createTagsInput({ defaultValue: ["Quick"], defaultSearchValue: "Win" });
    return <TagsInput store={store} />;
  });
  expect([removable(html), sentIn(html)]).toEqual([["Quick"], "Quick"]);
  expect(html).toContain('value="Win"');
});
