import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { ComboboxPopover } from "#/dist/index.js";

const targetOf = (html: string) => /<button[^>]*>/.exec(html)?.[0] ?? "";

const button = () => (
  <ComboboxPopover.Target>
    <button type="button">Pick</button>
  </ComboboxPopover.Target>
);

test("the server renders the closed target as a combobox and the value in the hidden input", () => {
  const html = renderToString(() => (
    <ComboboxPopover
      multiple
      name="city"
      defaultValue={["Tokyo", "Osaka"]}
      data={["Tokyo", "Osaka"]}
    >
      {button()}
    </ComboboxPopover>
  ));
  expect(targetOf(html)).toContain('role="combobox"');
  expect(targetOf(html)).toContain('aria-expanded="false"');
  expect(html).toMatch(/<input[^>]*type="hidden"[^>]*>/);
  expect(html).toContain('value="Tokyo,Osaka"');
});
