import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Chip } from "#/dist/index.js";
import { elementsOf, valuesOf } from "#/tests/markup.ts";

test.each([
  ["undefined", undefined, []],
  ["null", null, []],
  ["0", 0, ["0"]],
])("a chip given the value %s sends it as text, and none for no value", (_name, value, sent) => {
  const html = renderToString(() => <Chip value={value as never}>Tea</Chip>);
  const inputs = elementsOf(html).filter(({ tag }) => tag === "input");
  expect(inputs.flatMap((input) => valuesOf(input, "value"))).toEqual(sent);
});
