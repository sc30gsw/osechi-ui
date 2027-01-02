import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Indicator } from "#/dist/index.js";

test("an unstyled Indicator still holds its colour and its text colour for the app's own CSS", () => {
  const html = renderToString(() => <Indicator color="red" label="1" unstyled />);
  expect(html).toMatch(/--indicator-color:/);
  expect(html).toMatch(/--indicator-text-color:/);
});
