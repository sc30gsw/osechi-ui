import { JSDOM } from "jsdom";
import { expect, test } from "vite-plus/test";
import { tabStopsIn } from "#/src/index.ts";

function card(markup: string): HTMLElement {
  const { window } = new JSDOM(markup);
  window.Element.prototype.checkVisibility = () => true;
  return window.document.body;
}

const ids = (stops: readonly Element[]) => stops.map(({ id }) => id);

test("the stops are in the order of Tab, without what takes no Tab, and in the other order backwards", () => {
  const body = card(`
    <a id="link" href="#here">Link</a>
    <a>Without a place to go</a>
    <button disabled>Off</button>
    <button id="last">Last</button>
    <button id="first" tabindex="1">First</button>
  `);
  expect(ids(tabStopsIn(body))).toEqual(["first", "link", "last"]);
  expect(ids(tabStopsIn(body, { backwards: true }))).toEqual(["last", "link", "first"]);
});

test("a group of radios is one stop, and from a radio of it that radio", () => {
  const body = card(`
    <button id="before">Before</button>
    <input type="radio" name="size" id="small">
    <input type="radio" name="size" id="large">
  `);
  const from = body.querySelector("#small") ?? undefined;
  expect(ids(tabStopsIn(body))).toEqual(["before", "small"]);
  expect(ids(tabStopsIn(body, { backwards: true }))).toEqual(["large", "before"]);
  expect(ids(tabStopsIn(body, { from, backwards: true }))).toEqual(["small", "before"]);
});
