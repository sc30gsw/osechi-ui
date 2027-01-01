import { expect, onTestFinished, test } from "vite-plus/test";
import { placeOver } from "#/src/floating-indicator-place.ts";

function placesOf(html: string, parentStyle: string) {
  const parent = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => parent.remove());
  parent.style.cssText = `position: relative; ${parentStyle}`;
  parent.innerHTML = html;
  const scroller = parent.querySelector("[data-scrolled]");
  scroller?.scrollTo({ left: 40, top: 20 });
  const target = parent.querySelector("button") as HTMLElement;
  const plain = placeOver(target, parent);
  target.style.scale = "0.5";
  return { plain, pressed: placeOver(target, parent) };
}

const button = (style: string) =>
  `<button style="display: block; box-sizing: border-box; width: 80px; height: 30px; ${style}"></button>`;

test.each([
  [
    "in a scroller that is no box of its own",
    `<div data-scrolled style="overflow: scroll; width: 200px; height: 60px"><div style="width: 600px; height: 300px">${button("margin: 30px 50px")}</div></div>`,
    { top: 10, left: 10 },
  ],
  [
    "placed over a scroller that it does not scroll with",
    `<div data-scrolled style="overflow: scroll; width: 200px; height: 60px"><div style="width: 600px; height: 300px">${button("position: absolute; top: 30px; left: 50px")}</div></div>`,
    { top: 30, left: 50 },
  ],
  [
    "in a box with borders",
    `<div style="position: relative; width: 200px; border: solid; border-width: 10px 0 0 20px">${button("margin-left: 50px")}</div>`,
    { top: 10, left: 70 },
  ],
])("a target %s that a press makes smaller keeps its place", (_where, html, place) => {
  const { plain, pressed } = placesOf(html, "width: 400px; height: 200px");
  const expected = { ...place, width: 80, height: 30 };
  expect(plain).toEqual(expected);
  expect(pressed).toEqual(expected);
});

test.each(["content-box", "border-box"])(
  "a target far outside a small %s parent of a fractional size is found to the pixel",
  (sizing) => {
    const { plain } = placesOf(
      button("position: absolute; top: 2000px; left: 2000px"),
      `box-sizing: ${sizing}; width: 50.4px; height: 50.4px; padding: 2px; border: 1px solid`,
    );
    expect(plain?.top).toBeCloseTo(2000, 0);
    expect(plain?.left).toBeCloseTo(2000, 0);
  },
);

test("a target that a press makes smaller keeps its place while the page around its parent is scrolled and scaled", () => {
  const page = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => page.remove());
  page.style.cssText = "overflow: scroll; width: 300px; height: 100px; scale: 0.5";
  page.innerHTML = `<div style="position: relative; width: 600px; height: 400px">${button("margin-left: 50.5px; scale: 0.5")}</div>`;
  page.scrollTo({ left: 40, top: 20 });
  const parent = page.firstElementChild as HTMLElement;
  const target = page.querySelector("button") as HTMLElement;
  expect(placeOver(target, parent)).toEqual({ top: 0, left: 51, width: 80, height: 30 });
  target.style.scale = "none";
  expect(placeOver(target, parent)).toEqual({ top: 0, left: 50.5, width: 80, height: 30 });
});

test.each([
  ["of no height", "width: 400px"],
  ["of no width", "height: 200px; width: 0"],
])("a target placed over a parent %s keeps the fraction of its place", (_what, parentStyle) => {
  const { plain } = placesOf(
    button("position: absolute; top: 10.25px; left: 20.25px"),
    parentStyle,
  );
  expect(plain).toEqual({ top: 10.25, left: 20.25, width: 80, height: 30 });
});

test.each(["0 1", "1 0", "0 0"])(
  "a target in a parent drawn at the scale %s has the place it is laid out at",
  (scale) => {
    const { plain } = placesOf(
      button("margin-left: 50px"),
      `width: 400px; height: 200px; scale: ${scale}`,
    );
    expect(plain).toEqual({ top: 0, left: 50, width: 80, height: 30 });
  },
);

test("a target in a parent drawn smaller has the place it is laid out at", () => {
  const { pressed } = placesOf(
    button("margin-left: 50px"),
    "width: 400px; height: 200px; margin: 30px; scale: 0.5",
  );
  expect(pressed).toEqual({ top: 0, left: 50, width: 80, height: 30 });
});

test("a target fixed to the screen that a press makes smaller has the box it is drawn with", () => {
  const { plain, pressed } = placesOf(
    button("position: fixed; top: 60px; left: 100px"),
    "position: fixed; top: 0; left: 0; width: 400px; height: 200px",
  );
  expect(plain).toEqual({ top: 60, left: 100, width: 80, height: 30 });
  expect(pressed).toEqual({ top: 67.5, left: 120, width: 40, height: 15 });
});

test("a target in a parent that flows with the text has a place", () => {
  const { plain } = placesOf(
    `<span style="display: inline-block; width: 50px"></span>${button("display: inline-block")}`,
    "display: inline",
  );
  expect(plain).toMatchObject({ left: 50, width: 80, height: 30 });
});
