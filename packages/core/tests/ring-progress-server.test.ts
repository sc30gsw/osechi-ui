import { expect, test } from "vite-plus/test";
import { readsInOneRender, render } from "#/tests/fixture-markup.ts";

test("the sections are read once in a render, so a tooltip written in them is created once", () => {
  expect(readsInOneRender("RingProgress", "sections")).toBe(1);
});

test("the server writes the tooltip of a section in a hidden element, so a tooltip that is an element finds its node when the page hydrates", () => {
  const tooltip = (label: string) =>
    render("RingProgress", {
      sections: [{ "aria-label": "Tea", color: "teal", tooltip: label, value: 40 }],
    });

  expect(tooltip("Picked in May")).toMatch(/<span[^>]* hidden[^>]*>.*Picked in May.*<\/span>/s);
  expect(tooltip("")).not.toContain("hidden");
});
