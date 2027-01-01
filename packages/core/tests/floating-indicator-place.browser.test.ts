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
