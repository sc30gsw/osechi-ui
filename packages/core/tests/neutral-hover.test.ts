import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";

const source = join(import.meta.dirname, "../src");
const shadeOfGrey = /--osechi-color-gray-\d+/;

test("no component takes a shade of the grey palette, which an app's theme replaces: a grey surface and its hover have the tokens --osechi-color-default and --osechi-color-default-hover", () => {
  const taking = readdirSync(source).filter(
    (file) =>
      file !== "tokens.stylex.ts" && shadeOfGrey.test(readFileSync(join(source, file), "utf8")),
  );
  expect(taking).toEqual([]);
});
