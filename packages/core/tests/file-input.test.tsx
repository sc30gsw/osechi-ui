import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { FileInput } from "#/dist/index.js";

test("an attributes entry of the placeholder is written on it, also when its component has a prop of that name", () => {
  const html = renderToString(() => (
    <FileInput placeholder="Pick" attributes={{ placeholder: { unstyled: "from-the-app" } }} />
  ));
  expect(/<[^>]*\sunstyled="?from-the-app[^>]*>Pick/.test(html), html).toBe(true);
});
