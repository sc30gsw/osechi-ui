import { afterEach, expect, test } from "vite-plus/test";
import { isOutOfView } from "#/src/is-out-of-view.ts";

afterEach(() => {
  document.body.replaceChildren();
});

const scroller = "position: fixed; top: 0; left: 0; width: 100px; height: 100px;";
const own = "width: 20px; height: 20px;";

test.for([
  ["in a box that shows it", `overflow: auto; ${scroller}`, own, false],
  ["below what a box shows", `overflow: auto; ${scroller}`, `${own} margin-top: 300px`, true],
  ["beside what a box shows", `overflow: auto; ${scroller}`, `${own} margin-left: 300px`, true],
  ["beside the window", "", `${own} margin-left: 300vw`, true],
  ["below the window", "", `${own} margin-top: 300vh`, true],
  ["not drawn", "", "display: none", true],
  [
    "fixed to the window, out of a box that is not",
    `overflow: auto; ${scroller}`,
    `${own} position: fixed; top: 0; left: 200px`,
    false,
  ],
  [
    "placed by an ancestor of the box",
    "overflow: auto; width: 100px; height: 100px",
    `${own} position: absolute; top: 0; left: 200px`,
    false,
  ],
  ["out of a box that cuts off nothing", scroller, `${own} margin-top: 200px`, false],
  [
    "beside a box that cuts off above and below",
    `overflow-y: clip; ${scroller}`,
    `${own} margin-left: 200px`,
    false,
  ],
  [
    "below a box that cuts off above and below",
    `overflow-y: clip; ${scroller}`,
    `${own} margin-top: 200px`,
    true,
  ],
  [
    "below a line of text that is given an overflow",
    "display: inline; position: relative; overflow: hidden",
    `${own} position: absolute; top: 200px`,
    false,
  ],
  [
    "in a box that is not drawn itself",
    "overflow: hidden; display: contents",
    `${own} margin: 40px`,
    false,
  ],
] as const)("an element %s", ([, box, style, expected]) => {
  document.body.innerHTML = `<div style="${box}"><div id="own" style="${style}"></div></div>`;
  const element = document.querySelector("#own");
  if (element === null) throw new Error("the page has no element to look at.");
  expect(isOutOfView(element)).toBe(expected);
});
