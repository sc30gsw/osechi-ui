import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { elementCarrying, valuesOf } from "#/tests/markup.ts";

const given = {
  children: "Go",
  classes: { label: "consumer-label" },
  styles: { label: { color: "rgb(1, 2, 3)" } },
  vars: () => ({ label: { "--consumer": "1" } }),
};

const labelStyle = (html: string) => valuesOf(elementCarrying(html, "consumer-label"), "style")[0];

test("a Box given Button as component passes vars for Button's label as it passes classes and styles", () => {
  expect(labelStyle(renderBuilt("Box", { ...given, component: library.Button }))).toBe(
    labelStyle(renderBuilt("Button", given)),
  );
  expect(labelStyle(renderBuilt("Button", given))).toContain("--consumer:1");
});
