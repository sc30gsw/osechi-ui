import { applyRef } from "@solidjs/web";
import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { keepMeasures } from "#/src/measured-style.ts";

function laidOut(element: HTMLElement, style: Readonly<Record<string, string>>) {
  const [block, setBlock] = createSignal(true);
  document.body.append(element);
  const dispose = createRoot((end) => {
    const part = keepMeasures({ style }, ["--size"], block);
    applyRef(part["ref"] as Parameters<typeof applyRef<HTMLElement>>[0], element);
    return end;
  });
  flush();
  return {
    display: () => [element.style.display, element.style.getPropertyPriority("display")],
    setBlock: (next: boolean) => {
      setBlock(next);
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      element.remove();
    },
  };
}

test.each([null, "", "until-found"])(
  "a measured part whose hidden attribute is %o is laid out as a block over it, and keeps the attribute",
  (hidden) => {
    const element = document.createElement("div");
    if (hidden !== null) element.setAttribute("hidden", hidden);
    using part = laidOut(element, { color: "red" });

    expect(part.display()).toEqual(["block", "important"]);
    expect(element.getAttribute("hidden")).toBe(hidden);

    part.setBlock(false);

    expect(part.display()).toEqual(["", ""]);
    expect(element.getAttribute("hidden")).toBe(hidden);
  },
);

test("a measure that the style gives stays until one is written on the element", () => {
  const element = document.createElement("div");
  using part = laidOut(element, { "--size": "5px" });

  expect(element.style.getPropertyValue("--size")).toBe("5px");

  element.style.setProperty("--size", "9px");
  part.setBlock(false);

  expect(element.style.getPropertyValue("--size")).toBe("9px");
});

test("a measured part that its own style hides stays hidden", () => {
  using part = laidOut(document.createElement("div"), { display: "none" });

  expect(part.display()).toEqual(["none", ""]);
});
