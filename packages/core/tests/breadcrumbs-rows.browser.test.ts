import { expect, test } from "vite-plus/test";
import type * as BreadcrumbsRows from "#/src/breadcrumbs-rows.ts";

const { createRows } = (await import("#/dist/breadcrumbs-rows.js")) as typeof BreadcrumbsRows;

type Crumbs = Parameters<ReturnType<typeof createRows>>[0];

function element(html: string) {
  const host = document.createElement("div");
  host.innerHTML = html;
  const [only] = host.children;
  return only;
}

const separator = '<div aria-hidden="true">/</div>';

function fromTheServer(...parts: readonly string[]) {
  const nav = element(
    `<nav>${parts.map((part) => `<div data-breadcrumb="">${part}</div>`).join(separator)}</nav>`,
  );
  const rows = createRows(() => nav);
  const places = [...nav.querySelectorAll("[data-breadcrumb]")];
  return {
    places,
    rows,
    read: (crumbs: Crumbs, isHeld = true) =>
      rows(crumbs, isHeld).map(({ key, content }) => ({
        place: places.findIndex((place) => place === key),
        content: [content].flat(),
      })),
  };
}

test("while the server's markup waits, each crumb stays in the part that holds it", () => {
  const { places, read } = fromTheServer("<a>Home</a>", "Data", "2026");
  const [home] = places[0].children;
  const [data] = places[1].childNodes;
  const [year] = places[2].childNodes;
  expect(read([home, "Data", 2026])).toEqual([
    { place: 0, content: [home] },
    { place: 1, content: [data] },
    { place: 2, content: [year] },
  ]);
  expect(read([home, "Data", 2026])[1].content[0]).toBe(data);
});

test("crumbs that render nothing take no part", () => {
  const { places, read } = fromTheServer("<a>Home</a>", "Data");
  const [home] = places[0].children;
  const [data] = places[1].childNodes;
  expect(read([null, home, " \n ", false, "Data", undefined, ""])).toEqual([
    { place: 0, content: [home] },
    { place: 1, content: [data] },
  ]);
  expect(read([home, " ", "Data"], false).map(({ content }) => content)).toEqual([
    [home],
    ["Data"],
  ]);
});

test("a crumb that the markup does not hold yet stays beside the one before it", () => {
  const { places, read } = fromTheServer('<a>Home</a><template id="pl-1"></template>', "Data");
  const [home] = places[0].children;
  const late = element("<a>Late</a>");
  const [data] = places[1].childNodes;
  expect(read([home, late, "Data"])).toEqual([
    { place: 0, content: [home, late] },
    { place: 1, content: [data] },
  ]);
});

test("a text that differs from the server's keeps the text of the app, in the server's place", () => {
  const { places, read } = fromTheServer("<a>Home</a>", "  ", "Old");
  const [home] = places[0].children;
  expect(read([home, "New"])).toEqual([
    { place: 0, content: [home] },
    { place: 1, content: [] },
    { place: 2, content: ["New"] },
  ]);
});

test("equal texts fill the places in their order", () => {
  const { places, read } = fromTheServer("Data", "Data", "<a>End</a>");
  const [end] = places[2].children;
  const shown = read(["Data", "Data", end]);
  expect(shown.map(({ place, content }) => [place, content.length])).toEqual([
    [0, 1],
    [1, 1],
    [2, 1],
  ]);
  expect(shown[1].content[0]).toBe(places[1].firstChild);
});

test("once the markup is whole, a crumb keeps the part that held it, and a new one is its own", () => {
  const { places, rows, read } = fromTheServer("<a>Home</a>", "<a>Data</a>");
  const [home] = places[0].children;
  const [data] = places[1].children;
  const late = element("<a>Late</a>");
  read([home, late, data]);
  expect(rows([data, late, home], false)).toEqual([
    { key: places[1], content: data },
    { key: late, content: late },
    { key: places[0], content: home },
  ]);
  const other = element("<a>Other</a>");
  read([other, data]);
  expect(rows([home], false)).toEqual([{ key: home, content: home }]);
});

test("without markup each crumb is its own part, held or not", () => {
  const home = element("<a>Home</a>");
  for (const root of [undefined, element("<nav></nav>")]) {
    for (const isHeld of [true, false]) {
      expect(createRows(() => root)([home, "Data"], isHeld)).toEqual([
        { key: home, content: home },
        { key: "Data", content: "Data" },
      ]);
    }
  }
});

test("a text that finds no text left in the markup stays beside the crumb before it", () => {
  const { places, read } = fromTheServer("Data");
  expect(read(["Data", "Late", 7])).toEqual([
    { place: 0, content: [places[0].firstChild, "Late", 7] },
  ]);
});
