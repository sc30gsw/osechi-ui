import { expect, test } from "vite-plus/test";
import { createCollapseAxis } from "#/src/internal-collapse.ts";

test("derives initial entered and exited state, attributes, and styles for height and width axes", () => {
  const openHeight = createCollapseAxis("height", { expanded: true });
  expect(openHeight.state()).toBe("entered");
  expect(openHeight.getCollapseProps()["aria-hidden"]).toBe("false");
  expect(openHeight.getCollapseProps().inert).toBe(false);
  expect(openHeight.getCollapseProps().style).toEqual({ "box-sizing": "border-box" });

  const closedHeight = createCollapseAxis("height", { expanded: false });
  expect(closedHeight.state()).toBe("exited");
  expect(closedHeight.getCollapseProps()["aria-hidden"]).toBe("true");
  expect(closedHeight.getCollapseProps().inert).toBe(true);
  expect(closedHeight.getCollapseProps().style).toEqual({
    "box-sizing": "border-box",
    height: 0,
    overflow: "hidden",
    display: "none",
  });

  const keptWidth = createCollapseAxis("width", { expanded: false, keepMounted: true });
  expect(keptWidth.state()).toBe("exited");
  expect(keptWidth.getCollapseProps().style).toEqual({
    "box-sizing": "border-box",
    width: 0,
    overflow: "hidden",
  });
});
