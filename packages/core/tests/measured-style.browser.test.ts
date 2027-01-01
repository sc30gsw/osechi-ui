import { applyRef } from "@solidjs/web";
import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { keepMeasures } from "#/src/measured-style.ts";

type Style = Readonly<Record<string, string>>;

function laidOut(element: HTMLElement, first: Style) {
  const [block, setBlock] = createSignal(true);
  const [style, setStyle] = createSignal(first);
  document.body.append(element);
  const dispose = createRoot((end) => {
    const part = keepMeasures(
      {
        get style() {
          return style();
        },
      },
      ["--size"],
      block,
    );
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
    setStyle: (next: Style) => {
      setStyle(next);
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

test("a measure written on the element stays over the one that a new style gives", () => {
  const element = document.createElement("div");
  using part = laidOut(element, { "--size": "5px" });
  element.style.setProperty("--size", "9px");

  part.setStyle({ "--size": "6px", color: "red" });

  expect(element.style.getPropertyValue("--size")).toBe("9px");
  expect(element.style.color).toBe("red");
});

test("a measured part that is no block any more has the display of its own style again", () => {
  using part = laidOut(document.createElement("div"), { display: "flex" });
  expect(part.display()).toEqual(["block", "important"]);

  part.setBlock(false);

  expect(part.display()).toEqual(["flex", ""]);
});

test("a measured part without a layout of its own is laid out as its style says, and gives its element to its ref", () => {
  const element = document.body.appendChild(document.createElement("div"));
  const heard: Element[] = [];
  const dispose = createRoot((end) => {
    const part = keepMeasures(
      { style: { display: "flex" }, ref: (made: Element) => heard.push(made) },
      ["--size"],
    );
    expect(Object.keys(part)).not.toContain("style");
    applyRef(part["ref"] as Parameters<typeof applyRef<HTMLElement>>[0], element);
    return end;
  });
  flush();

  expect(element.style.cssText).toBe("display: flex;");
  expect(heard).toEqual([element]);
  dispose();
  element.remove();
});

test("a measured part that is no block any more keeps no display that its engine refuses", () => {
  using part = laidOut(document.createElement("div"), { display: "flex !important" });
  expect(part.display()).toEqual(["block", "important"]);

  part.setBlock(false);

  expect(part.display()).toEqual(["", ""]);
});
