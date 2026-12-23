import { expect, test } from "vite-plus/test";
import { render } from "#/tests/fixture-markup.ts";
import { type Element, elementsOf, valuesOf } from "#/tests/markup.ts";

const given = { "data-testId": "x", "data-empty": "" };

const dataOn = (element: Element | undefined, names = /^data-(test|empty)/i) =>
  Object.fromEntries((element?.attributes ?? []).filter(([name]) => names.test(name)));

const everyDataName = (html: string) =>
  elementsOf(html).flatMap((element) => Object.keys(dataOn(element)));

const isDialog = (element: Element) => valuesOf(element, "role")[0] === "dialog";
const isClose = (element: Element) => valuesOf(element, "data-slot")[0] === "dialog-close";

test("TextInput writes each data attribute of attributes.root once, under the name and with the value given", () => {
  const html = render("TextInput", { attributes: { root: given } });
  expect(everyDataName(html).sort()).toEqual(["data-empty", "data-testId"]);
  expect(dataOn(elementsOf(html)[0])).toEqual({ "data-testId": "x", "data-empty": true });
});

test("Modal writes each data attribute of attributes.root once, under the name given", () => {
  const html = render("Modal", { withinPortal: false, opened: true, attributes: { root: given } });
  expect(everyDataName(html).sort()).toEqual(["data-empty", "data-testId"]);
});

test("Modal writes the data attributes of attributes.close on its close button as it writes those of attributes.content", () => {
  const html = render("Modal", {
    withinPortal: false,
    opened: true,
    attributes: { content: given, close: given },
  });
  const elements = elementsOf(html);
  expect(dataOn(elements.find(isDialog)), "content").toEqual({
    "data-testId": "x",
    "data-empty": true,
  });
  expect(dataOn(elements.find(isClose)), "close").toEqual({
    "data-testId": "x",
    "data-empty": true,
  });
  expect(everyDataName(html)).toHaveLength(4);
});

test("Modal's closeButtonProps write each data attribute of attributes.root once", () => {
  const html = render("Modal", {
    withinPortal: false,
    opened: true,
    closeButtonProps: { attributes: { root: given } },
  });
  expect(dataOn(elementsOf(html).find(isClose))).toEqual({
    "data-testId": "x",
    "data-empty": true,
  });
  expect(everyDataName(html)).toHaveLength(2);
});

test("Modal writes mod on its root, under the data attributes of attributes.root", () => {
  const html = render("Modal", {
    withinPortal: false,
    opened: true,
    centered: true,
    mod: { mine: "mod", over: "mod" },
    attributes: { root: { "data-over": "attributes" } },
  });
  expect(dataOn(elementsOf(html)[0], /^data-(mine|over|centered)$/)).toEqual({
    "data-mine": "mod",
    "data-over": "attributes",
    "data-centered": true,
  });
});

test("TextInput writes mod on its root, under the data attributes of attributes.root", () => {
  const html = render("TextInput", {
    mod: { mine: "mod", over: "mod" },
    attributes: { root: { "data-over": "attributes" } },
  });
  expect(dataOn(elementsOf(html)[0], /^data-(mine|over|centered)$/)).toEqual({
    "data-mine": "mod",
    "data-over": "attributes",
  });
});
