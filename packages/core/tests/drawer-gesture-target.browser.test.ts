import { expect, onTestFinished, test } from "vite-plus/test";
import { canPullFrom, placeOf } from "#/src/drawer-gesture-target.ts";

function placed(style: string) {
  const element = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => element.remove());
  element.style.cssText = `position: fixed; width: 300px; height: 200px; ${style}`;
  return element;
}

test.each([
  { edge: "bottom", translate: "0px 40px", offset: 40, size: 200 },
  { edge: "bottom", translate: "30px 0px", offset: 0, size: 200 },
  { edge: "bottom", translate: "0px -40px", offset: 0, size: 200 },
  { edge: "top", translate: "0px -40px", offset: 40, size: 200 },
  { edge: "right", translate: "30px", offset: 30, size: 300 },
  { edge: "left", translate: "-30px", offset: 30, size: 300 },
  { edge: "left", translate: "none", offset: 0, size: 300 },
] as const)(
  "a Drawer at the $edge moved by $translate is $offset px on its way out",
  ({ edge, translate, offset, size }) => {
    expect(placeOf(placed(`translate: ${translate}`), edge, false)).toEqual({ offset, size });
  },
);

function pullsFrom(target: Element, boundary: Element, edge: "top" | "right" | "bottom") {
  let pulls: boolean | undefined;
  boundary.addEventListener(
    "pointerdown",
    (press) => {
      pulls = canPullFrom(boundary, press, edge);
    },
    { once: true },
  );
  target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  return pulls;
}

test.each([
  { says: "scrolls with a scrollbar", style: "overflow: scroll", edge: "top", pulls: false },
  { says: "lets its content out", style: "overflow: visible", edge: "top", pulls: true },
  { says: "cuts its content", style: "overflow: hidden", edge: "top", pulls: true },
  { says: "scrolls down only", style: "overflow: hidden auto", edge: "top", pulls: false },
  {
    says: "scrolls across",
    style: "overflow: scroll hidden; direction: rtl",
    edge: "right",
    pulls: false,
  },
] as const)(
  "a press on a part that $says pulls a Drawer at the $edge: $pulls",
  ({ style, edge, pulls }) => {
    const boundary = placed("");
    const part = boundary.appendChild(document.createElement("div"));
    part.style.cssText = `width: 100px; height: 100px; ${style}`;
    part.appendChild(document.createElement("div")).style.cssText = "width: 300px; height: 300px";
    expect(pullsFrom(part, boundary, edge)).toBe(pulls);
  },
);

test("a part scrolled to the end of content that is taller by less than a pixel pulls a Drawer at the bottom", () => {
  const boundary = placed("");
  const part = boundary.appendChild(document.createElement("div"));
  part.style.cssText = "overflow: auto; zoom: 3; width: 100px; height: 100px";
  part.appendChild(document.createElement("div")).style.height = "100.4px";
  part.scrollTo(0, 1000);
  expect(pullsFrom(part, boundary, "bottom")).toBe(true);
});

test("a press inside a shadow root of the content pulls the Drawer, and one on a field there does not", () => {
  const boundary = placed("");
  const inside = boundary.appendChild(document.createElement("div")).attachShadow({ mode: "open" });
  const text = inside.appendChild(document.createElement("p"));
  const field = inside.appendChild(document.createElement("input"));
  expect(pullsFrom(text, boundary, "bottom")).toBe(true);
  expect(pullsFrom(field, boundary, "bottom")).toBe(false);
});
