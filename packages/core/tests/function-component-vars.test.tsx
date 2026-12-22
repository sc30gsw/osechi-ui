import { expect, test } from "vite-plus/test";
import { library, renderBuilt } from "#/tests/built-library.ts";
import { classesOf, elementCarrying, valuesOf } from "#/tests/markup.ts";

const given = {
  classes: { label: "consumer-label" },
  styles: { label: { color: "rgb(1, 2, 3)" } },
  vars: () => ({ label: { "--consumer": "1" } }),
};

const labelOf = (html: string) => {
  const label = elementCarrying(html, "osechi-Button-label");
  return { classes: classesOf(label), style: valuesOf(label, "style") };
};

test("a Box given Button as component gives Button's label none of its classes, styles and vars, which a Button given them puts there", () => {
  const inside = labelOf(
    renderBuilt("Box", { ...given, component: library.Button, children: "Go" }),
  );
  const direct = labelOf(renderBuilt("Button", { ...given, children: "Go" }));

  expect(inside).toEqual(labelOf(renderBuilt("Button", { children: "Go" })));
  expect(direct.classes).toContain("consumer-label");
  expect(direct.style[0]).toContain("--consumer:1");
});
