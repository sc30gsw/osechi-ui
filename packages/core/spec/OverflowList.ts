import { expect } from "vite-plus/test";
import { atRest, computed, framesDrawn, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "data",
    "renderItem",
    "renderOverflow",
    "maxRows",
    "maxVisibleItems",
    "minVisibleItems",
    "gap",
    "collapseFrom",
    "getItemKey",
  ],
  parts: ["root"],
  variables: ["--ol-gap"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Item = readonly [name: string, width: number];

const box = (name: string, width: number, style: Readonly<Record<string, string>> = {}) => {
  const element = document.createElement("div");
  element.textContent = name;
  Object.assign(element.style, {
    height: "10px",
    overflow: "hidden",
    width: `${width}px`,
    ...style,
  });
  return element;
};

const five: readonly Item[] = [
  ["a", 40],
  ["b", 40],
  ["c", 40],
  ["d", 40],
  ["e", 40],
];

const drawing = {
  renderItem: ([name, width]: Item) => box(name, width),
  renderOverflow: (items: readonly Item[]) => box(`+${items.length}`, 30),
};

const list = (props: Props = {}): Fixture =>
  unbuilt("OverflowList", { data: five, gap: 10, w: 150, ...drawing, ...props });

const shownIn = (root: HTMLElement) =>
  [...root.querySelectorAll("div")]
    .filter((element) => element.childElementCount === 0)
    .map((element) => element.textContent);

const eventually = (root: HTMLElement, expected: readonly string[], says?: string) =>
  expect.poll(() => shownIn(root), { message: says }).toEqual(expected);

const restWidth = { now: 30 };

const firstReport: { shown?: readonly string[] } = {};

const reportsTheFirstSize = (root: HTMLElement) => {
  const sizes = new ResizeObserver(() => {
    firstReport.shown = shownIn(root);
    sizes.disconnect();
  });
  sizes.observe(root);
};

const drawnTimes = { all: 0, e: 0 };

const entries: readonly Entry[] = [
  {
    id: "OverflowList.fit.one-row",
    says: "it shows the items that fit in one row beside the one that stands for the rest",
    about: "prop data",
    fixture: list(),
    assert: async ({ root }) => {
      await eventually(root, ["a", "b", "+3"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.before-sizes-are-reported",
    says: "it fits before the browser reports the first sizes, so the page reports no loop of resizes",
    about: "prop data",
    fixture: list({ ref: reportsTheFirstSize }),
    assert: async () => {
      await expect.poll(() => firstReport.shown).toEqual(["a", "b", "+3"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.all",
    says: "where every item fits it shows them all and nothing for the rest",
    about: "prop data",
    fixture: list({ w: 240 }),
    assert: async ({ root }) => {
      await eventually(root, ["a", "b", "c", "d", "e"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.follows-width",
    says: "it follows its width as it grows and shrinks",
    about: "prop data",
    fixture: list(),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      update({ w: 240 });
      await eventually(root, ["a", "b", "c", "d", "e"], "wider");
      update({ w: 90 });
      await eventually(root, ["a", "+4"], "narrower");
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.follows-items",
    says: "it measures again when an item or what stands for the rest changes its width by itself",
    about: "prop renderItem",
    fixture: list({
      renderOverflow: (items: readonly Item[]) => box(`+${items.length}`, restWidth.now),
    }),
    assert: async ({ root }) => {
      restWidth.now = 30;
      await eventually(root, ["a", "b", "+3"]);
      const [first, , rest] = [...root.querySelectorAll<HTMLElement>("div")].filter(
        (element) => element.childElementCount === 0,
      );
      if (first === undefined || rest === undefined) throw new Error("the list shows no items");
      restWidth.now = 60;
      rest.style.width = "60px";
      await eventually(root, ["a", "+4"], "a wider indicator");
      restWidth.now = 30;
      first.style.width = "125px";
      await eventually(root, ["+5"], "a wider item");
    },
    status: "holds",
  },
  {
    id: "OverflowList.data.changes",
    says: "it follows other data, and the same items in another order",
    about: "prop data",
    fixture: list(),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      const wide: readonly Item[] = [["wide", 100], ...five.slice(0, 4)];
      update({ data: wide });
      await eventually(root, ["wide", "+4"], "a wide first item");
      update({ data: wide.toReversed() });
      await eventually(root, ["d", "c", "+3"], "in another order");
      update({ data: [] });
      await eventually(root, [], "no items");
    },
    status: "holds",
  },
  {
    id: "OverflowList.max-rows.rows",
    says: "maxRows gives the items more rows, and what stands for the rest ends the last one",
    about: "prop maxRows",
    fixture: list({ maxRows: 2, w: 90 }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "c", "+2"]);
      update({ maxRows: 1 });
      await eventually(root, ["a", "+4"], "one row");
      update({ maxRows: 0 });
      await eventually(root, ["+5"], "no row");
    },
    status: "holds",
  },
  {
    id: "OverflowList.max-visible-items.limit",
    says: "maxVisibleItems shows no more items, however many fit",
    about: "prop maxVisibleItems",
    fixture: list({ maxVisibleItems: 3, w: 600 }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "c", "+2"]);
      update({ maxVisibleItems: 0 });
      await eventually(root, ["+5"], "none");
      update({ maxVisibleItems: Number.POSITIVE_INFINITY });
      await eventually(root, ["a", "b", "c", "d", "e"], "no limit");
      update({ maxVisibleItems: 1 });
      await eventually(root, ["a", "+4"], "one");
      update({ maxVisibleItems: Number.NaN });
      await eventually(root, ["a", "b", "c", "d", "e"], "not a number");
    },
    status: "holds",
  },
  {
    id: "OverflowList.min-visible-items.keeps",
    says: "minVisibleItems keeps items that do not fit, up to maxVisibleItems",
    about: "prop minVisibleItems",
    fixture: list({ minVisibleItems: 2, w: 20 }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      update({ maxVisibleItems: 1 });
      await eventually(root, ["a", "+4"], "the limit wins");
    },
    status: "holds",
  },
  {
    id: "OverflowList.collapse-from.start",
    says: 'collapseFrom="start" keeps the last items, gives each its place in data, and puts what stands for the rest before them',
    about: "prop collapseFrom",
    fixture: list({
      collapseFrom: "start",
      renderItem: ([name, width]: Item, index: number) => box(`${name}${index}`, width),
    }),
    assert: async ({ root }) => {
      await eventually(root, ["+3", "d3", "e4"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.gap.width",
    says: "the gap counts, as a number of pixels or a key of the spacing scale",
    about: "prop gap",
    fixture: list({ gap: 0, w: 110 }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      update({ gap: "md" });
      await eventually(root, ["a", "+4"], "a wider gap");
      expect(computed(root, "column-gap"), "the gap").toBe("16px");
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-overflow.text",
    says: "what stands for the rest may be a text, which takes its own width",
    about: "prop renderOverflow",
    fixture: list({
      style: { "font-size": "20px" },
      renderOverflow: () => "more than you see here",
    }),
    assert: async ({ root }) => {
      await expect.poll(() => root.textContent).toBe("more than you see here");
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-overflow.parts",
    says: "what stands for the rest may be texts beside elements, which stand in one box and take its width",
    about: "prop renderOverflow",
    fixture: list({
      renderOverflow: () => [
        box("", 40, { display: "inline-block" }),
        "\u200b",
        box("", 40, { display: "inline-block" }),
      ],
    }),
    assert: async ({ root }) => {
      await expect.poll(() => shownIn(root).filter(Boolean)).toEqual(["a"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-overflow.nothing",
    says: "nothing for the rest takes no space and no gap",
    about: "prop renderOverflow",
    fixture: list({ renderOverflow: () => null, w: 140 }),
    assert: async ({ root }) => {
      await expect.poll(() => shownIn(root).filter(Boolean)).toEqual(["a", "b", "c"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-overflow.kept",
    says: "what stands for the rest stays the same element while no other item could fit, so an open dropdown stays open",
    about: "prop renderOverflow",
    fixture: list({
      w: 135,
      renderItem: ([name, width]: Item) => {
        drawnTimes.all += 1;
        return box(name, width);
      },
    }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      const rest = root.lastElementChild?.firstElementChild;
      for (const w of [145, 138, 132]) {
        update({ w });
        await atRest();
        expect(shownIn(root)).toEqual(["a", "b", "+3"]);
        expect(root.lastElementChild?.firstElementChild, `at ${w}px`).toBe(rest);
      }
      const settled = drawnTimes.all;
      await framesDrawn(5);
      expect(drawnTimes.all, "nothing is drawn again once it fits").toBe(settled);
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.wider",
    says: "a list that grows shows as many items as one that starts at that width",
    about: "prop renderOverflow",
    fixture: list({
      w: 145,
      renderOverflow: (items: readonly Item[]) => box(`+${items.length}`, items.length * 10),
    }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      update({ w: 170 });
      await eventually(root, ["a", "b", "c", "+2"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.fit.no-loop",
    says: "measuring raises no error of the window",
    about: "prop data",
    fixture: list({ w: 600 }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "c", "d", "e"]);
      const errors: string[] = [];
      const heard = ({ message }: ErrorEvent) => errors.push(message);
      window.addEventListener("error", heard);
      update({ w: 90 });
      await eventually(root, ["a", "+4"]);
      await atRest();
      window.removeEventListener("error", heard);
      expect(errors).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-item.svg",
    says: "an item may be an svg",
    about: "prop renderItem",
    fixture: list({
      renderItem: ([, width]: Item) => {
        const drawing = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        drawing.style.cssText = `flex: none; height: 10px; width: ${width}px`;
        return drawing;
      },
    }),
    assert: async ({ root }) => {
      await eventually(root, ["+3"]);
      await expect.poll(() => root.querySelectorAll("svg").length).toBe(2);
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-overflow.margins",
    says: "margins count, but an auto margin that pushes what stands for the rest away does not",
    about: "prop renderOverflow",
    fixture: list({
      renderOverflow: (items: readonly Item[]) =>
        box(`+${items.length}`, 30, { marginLeft: "auto" }),
    }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      update({
        renderOverflow: (items: readonly Item[]) =>
          box(`+${items.length}`, 30, { marginLeft: "30px" }),
      });
      await eventually(root, ["a", "+4"], "a margin of 30 pixels");
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-item.grows",
    says: "items that grow are measured before they do",
    about: "prop renderItem",
    fixture: list({
      renderItem: ([name, width]: Item) => box(name, width, { flexGrow: "1" }),
    }),
    assert: async ({ root }) => {
      await eventually(root, ["a", "b", "+3"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.render-item.hidden-siblings",
    says: "a hidden or absolutely positioned element beside an item takes no space",
    about: "prop renderItem",
    fixture: list({
      renderItem: ([name, width]: Item) => [
        box(name, width),
        box("", 90, { position: "absolute" }),
        box("", 90, { display: "none" }),
      ],
    }),
    assert: async ({ root }) => {
      await expect.poll(() => shownIn(root).filter(Boolean)).toEqual(["a", "b", "+3"]);
    },
    status: "holds",
  },
  {
    id: "OverflowList.variable.ol-gap",
    says: "--ol-gap is the space between two items",
    about: "variable --ol-gap",
    fixture: list({ gap: undefined, style: { "--ol-gap": "14px" } }),
    assert: ({ root }) => {
      expect(computed(root, "column-gap")).toBe("14px");
    },
    status: "holds",
  },
  {
    id: "OverflowList.get-item-key.kept",
    says: "data written anew with the same keys is not measured again, so an item that does not fit is not drawn",
    about: "prop getItemKey",
    fixture: list({
      getItemKey: ([name]: Item) => name,
      renderItem: ([name, width]: Item) => {
        if (name === "e") drawnTimes.e += 1;
        return box(name, width);
      },
    }),
    assert: async ({ root, update }) => {
      await eventually(root, ["a", "b", "+3"]);
      await atRest();
      const anew = () => five.map(([name, width]): Item => [name, width]);
      drawnTimes.e = 0;
      update({ data: anew() });
      await atRest();
      expect(shownIn(root), "the same items").toEqual(["a", "b", "+3"]);
      expect(drawnTimes.e, "with keys").toBe(0);
      update({ getItemKey: undefined });
      await atRest();
      drawnTimes.e = 0;
      update({ data: anew() });
      await expect.poll(() => drawnTimes.e, { message: "without" }).toBeGreaterThan(0);
    },
    status: "holds",
  },
];

export const overflowListSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "OverflowList",
      reference,
      fixture: (props) => list(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...entries,
  ],
};
