import { expect } from "vite-plus/test";
import { backgroundOf, computed, painted, testColours, textOf, unbuilt } from "#/spec/fixtures.ts";
import type {
  AnyNode,
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "size",
    "controller",
    "total",
    "value",
    "defaultValue",
    "onChange",
    "disabled",
    "siblings",
    "boundaries",
    "color",
    "radius",
    "onNextPage",
    "onPreviousPage",
    "onFirstPage",
    "onLastPage",
    "getItemProps",
    "autoContrast",
    "startValue",
    "layout",
    "withEdges",
    "withControls",
    "getControlProps",
    "nextIcon",
    "previousIcon",
    "lastIcon",
    "firstIcon",
    "dotsIcon",
    "gap",
    "hideWithOnePage",
    "withPages",
    "formatLabel",
  ],
  parts: ["root", "control", "dots", "items", "label"],
  variables: [
    "--pagination-control-size",
    "--pagination-control-radius",
    "--pagination-control-fz",
    "--pagination-active-bg",
    "--pagination-active-color",
  ],
  exports: [
    "PaginationRoot",
    "PaginationControl",
    "PaginationDots",
    "PaginationFirst",
    "PaginationLast",
    "PaginationNext",
    "PaginationPrevious",
    "PaginationItems",
    "PaginationLabel",
  ],
  polymorphic: false,
} as const satisfies Reference;

type PaginationEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const pagination = (props: Props = {}): Node<"Pagination"> =>
  unbuilt("Pagination", { total: 10, ...props });

const composed = (props: Props, members: readonly AnyNode[]): Node<"Pagination.Root"> =>
  unbuilt("Pagination.Root", { total: 10, ...props }, members);

const beside = (shown: AnyNode): Fixture =>
  unbuilt("Box", {}, [unbuilt("Box", { component: "input", "aria-label": "Search" }), shown]);

const control = { of: "Pagination.Control", part: "root" } as const;
const dots = { of: "Pagination.Dots", part: "root" } as const;
const items = { of: "Pagination.Items", part: "root" } as const;
const label = { of: "Pagination.Label", part: "root" } as const;
const group = { of: "Group", part: "root" } as const;

const edges = {
  first: "First page",
  previous: "Previous page",
  next: "Next page",
  last: "Last page",
} as const;

type Edge = keyof typeof edges;
const everyEdge = Object.keys(edges) as Edge[];

const handlers = {
  first: "onFirstPage",
  previous: "onPreviousPage",
  next: "onNextPage",
  last: "onLastPage",
} as const;

const edgeMembers = { first: "First", previous: "Previous", next: "Next", last: "Last" } as const;

const landings = { first: 1, previous: 4, next: 6, last: 10 } as const;

const setByAnApp = [
  ["--pagination-control-size", "50px", "height"],
  ["--pagination-control-radius", "3px", "border-top-left-radius"],
  ["--pagination-control-fz", "20px", "font-size"],
  ["--pagination-active-bg", olive, "background-color"],
  ["--pagination-active-color", salmon, "color"],
] as const;

type Drawn = Pick<Rendered, "root">;

function found<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(`The page holds no ${what}.`);
  return value;
}

const edgeOf = ({ root }: Drawn, edge: Edge): HTMLElement =>
  found(root.querySelector<HTMLElement>(`[aria-label="${edges[edge]}"]`), `${edge} control`);

const pageOf = ({ root }: Drawn, page: number): HTMLElement =>
  found(
    [...root.querySelectorAll<HTMLElement>("button")].find(
      ({ textContent }) => textContent === String(page),
    ),
    `control of page ${page}`,
  );

const said = ({ root }: Drawn) =>
  [...root.querySelectorAll('[aria-current="page"]')].map(({ textContent }) => textContent);

const drawnIn = ({ root }: Drawn) =>
  [...root.querySelectorAll('button, [aria-hidden="true"]:not(svg)')].map(
    (each) => each.getAttribute("aria-label") ?? (each.textContent || "dots"),
  );

const isDisabled = (element: HTMLElement) => element.matches(":disabled");

const disabledEdges = (drawn: Drawn, among: readonly Edge[] = everyEdge) =>
  among.filter((edge) => isDisabled(edgeOf(drawn, edge)));

const pressFocused = (element: HTMLElement) => {
  element.focus();
  element.click();
};

const calls: unknown[] = [];
const hears = (name: string) => () => void calls.push(name);

const controllerOf = (state: {
  readonly active: number;
  readonly total: number;
  readonly startValue: number;
  readonly range: readonly (number | "dots")[];
}) => ({
  active: () => state.active,
  total: () => state.total,
  startValue: () => state.startValue,
  range: () => state.range,
  setPage: (page: number) => void calls.push(page),
  first: hears("first"),
  previous: hears("previous"),
  next: hears("next"),
  last: hears("last"),
});

const sizes = { xs: 22, sm: 26, md: 32, lg: 38, xl: 44 } as const;
const fontSizes = { xs: "12px", sm: "12px", md: "14px", lg: "16px", xl: "18px" } as const;

const entries: readonly PaginationEntry[] = [
  {
    id: "Pagination.root.element",
    says: "the root is a nav, which holds a Group of the previous control, the pages and the next control",
    about: "part root",
    fixture: pagination({ total: 3, "aria-label": "Results" }),
    assert: (drawn) => {
      expect(drawn.root.localName, "element").toBe("nav");
      expect(drawn.root.getAttribute("aria-label"), "its name").toBe("Results");
      expect(drawn.root.firstElementChild, "the group").toBe(drawn.at(group));
      expect(drawnIn(drawn), "in order").toEqual(["Previous page", "1", "2", "3", "Next page"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.accessibility.axe",
    says: "a named Pagination has no accessibility violation, with every control, with a colour, and while disabled",
    about: "every part",
    fixture: pagination({ "aria-label": "Results", withEdges: true, defaultValue: 5 }),
    assert: async ({ axe, update }) => {
      expect(await axe(), "neutral").toEqual([]);
      update({ color: "green" });
      expect(await axe(), "with a colour").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pagination.accessibility.names",
    says: "the edge controls are named First page, Previous page, Next page and Last page, and a given aria-label replaces the name",
    about: "prop getControlProps",
    fixture: pagination({ withEdges: true }),
    assert: (drawn) => {
      const names = () =>
        [...drawn.root.querySelectorAll("button[aria-label]")].map((each) =>
          each.getAttribute("aria-label"),
        );
      expect(names(), "of its own").toEqual(Object.values(edges));
      drawn.update({ getControlProps: (edge: string) => ({ "aria-label": `Go to ${edge}` }) });
      expect(names(), "given").toEqual(everyEdge.map((edge) => `Go to ${edge}`));
    },
    status: "holds",
  },
  {
    id: "Pagination.accessibility.current",
    says: "the active page alone has aria-current=page and data-active",
    about: "part control",
    fixture: pagination({ defaultValue: 4 }),
    assert: (drawn) => {
      const active = () =>
        [...drawn.root.querySelectorAll("[data-active]")].map(({ textContent }) => textContent);
      expect([said(drawn), active()], "at first").toEqual([["4"], ["4"]]);
      pageOf(drawn, 5).click();
      drawn.update({});
      expect([said(drawn), active()], "after a press").toEqual([["5"], ["5"]]);
    },
    status: "holds",
  },
  {
    id: "Pagination.accessibility.dots",
    says: "the dots are hidden from assistive technology",
    about: "part dots",
    fixture: pagination({ defaultValue: 5 }),
    assert: ({ all }) => {
      expect(
        all(dots).map((each) => each.getAttribute("aria-hidden")),
        "aria-hidden",
      ).toEqual(["true", "true"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.total.none",
    says: "nothing renders while total is 0, below 0 or not given, and the pagination comes with its pages",
    about: "prop total",
    fixture: unbuilt("Box", {}, [unbuilt("Pagination", { total: 0 })]),
    assert: ({ root, update }) => {
      for (const total of [0, -2, undefined]) {
        update({ total }, 1);
        expect(root.childElementCount, `total ${total}`).toBe(0);
      }
      update({ total: 2 }, 1);
      expect(root.querySelectorAll("nav"), "total 2").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Pagination.total.one",
    says: "hideWithOnePage renders nothing for one page, which shows without it",
    about: "prop hideWithOnePage",
    fixture: unbuilt("Box", {}, [unbuilt("Pagination", { total: 1, hideWithOnePage: true })]),
    assert: ({ root, update }) => {
      expect(root.childElementCount, "hidden").toBe(0);
      update({ hideWithOnePage: false }, 1);
      expect(root.querySelectorAll("nav"), "shown").toHaveLength(1);
      update({ hideWithOnePage: true, total: 2 }, 1);
      expect(root.querySelectorAll("nav"), "two pages").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Pagination.total.fraction",
    says: "a fraction of a page is cut off: the last whole page disables the next and the last control",
    about: "prop total",
    fixture: pagination({ total: 3.7, defaultValue: 3, withEdges: true }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "drawn").toEqual([
        "First page",
        "Previous page",
        "1",
        "2",
        "3",
        "Next page",
        "Last page",
      ]);
      expect(disabledEdges(drawn), "disabled").toEqual(["next", "last"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.total.one-of-a-range",
    says: "hideWithOnePage counts the pages there are: a fraction past the first page is no second one, and startValue moves the first",
    about: "prop hideWithOnePage",
    fixture: unbuilt("Box", {}, [unbuilt("Pagination", { total: 1.5, hideWithOnePage: true })]),
    assert: ({ root, update }) => {
      const pages = () =>
        [...root.querySelectorAll("button:not([aria-label])")].map(
          ({ textContent }) => textContent,
        );
      expect(pages(), "total 1.5").toEqual([]);
      update({ total: 5, startValue: 5 }, 1);
      expect(pages(), "page 5 alone").toEqual([]);
      update({ total: 2, startValue: 0 }, 1);
      expect(pages(), "startValue 0 counts as 1").toEqual(["1", "2"]);
      update({ total: 1 }, 1);
      expect(pages(), "startValue 0, one page").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pagination.total.not-a-number",
    says: "a composed Pagination.Root whose total is NaN has its first page alone",
    about: "prop total",
    fixture: composed({ total: Number.NaN, layout: "responsive" }, [
      unbuilt("Pagination.First", {}),
      unbuilt("Pagination.Previous", {}),
      unbuilt("Pagination.Items", {}),
      unbuilt("Pagination.Label", {}),
      unbuilt("Pagination.Next", {}),
      unbuilt("Pagination.Last", {}),
    ]),
    assert: (drawn) => {
      expect(drawn.at(label).textContent, "the label").toBe("Page 1 of 1");
      expect(drawnIn(drawn), "the controls").toEqual([
        "First page",
        "Previous page",
        "1",
        "Next page",
        "Last page",
      ]);
      expect(disabledEdges(drawn), "disabled").toEqual(everyEdge);
    },
    status: "holds",
  },
  {
    id: "Pagination.theme.root-defaults",
    says: "the theme's defaultProps of PaginationRoot reach what a Pagination draws itself: the label of the responsive layout and the pages of total, under the ones of Pagination",
    about: "prop layout",
    fixture: unbuilt(
      "OsechiProvider",
      {
        theme: {
          components: {
            PaginationRoot: { defaultProps: { layout: "responsive", total: 7, startValue: 6 } },
          },
        },
      },
      [unbuilt("Box", {}, [unbuilt("Pagination", { w: 300 })])],
    ),
    assert: ({ at, all, update }) => {
      const shown = () => [items, label].map((part) => computed(at(part), "display"));
      expect(shown(), "narrow").toEqual(["none", "flex"]);
      expect(at(label).textContent, "total").toBe("Page 6 of 7");
      update({ total: 6, hideWithOnePage: true }, 2);
      expect(all(items), "one page").toHaveLength(0);
      update({ total: 9 }, 2);
      update({
        theme: {
          components: {
            PaginationRoot: { defaultProps: { layout: "responsive" } },
            Pagination: { defaultProps: { layout: "default" } },
          },
        },
      });
      expect(all(label), "the default layout of Pagination").toHaveLength(0);
      expect(computed(at(items), "display"), "its pages").toBe("contents");
    },
    status: "holds",
  },
  {
    id: "Pagination.edges.disabled",
    says: "first and previous are disabled on the first page, next and last on the last one, and none between",
    about: "prop withEdges",
    fixture: pagination({ withEdges: true, value: 1 }),
    assert: (drawn) => {
      expect(disabledEdges(drawn), "first page").toEqual(["first", "previous"]);
      drawn.update({ value: 5 });
      expect(disabledEdges(drawn), "between").toEqual([]);
      drawn.update({ value: 10 });
      expect(disabledEdges(drawn), "last page").toEqual(["next", "last"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.start-value.edges",
    says: "with startValue the pages begin there, first and previous are disabled on it, and first goes to it",
    about: "prop startValue",
    fixture: pagination({ withEdges: true, startValue: 5, total: 15 }),
    assert: (drawn) => {
      expect(said(drawn), "the first active page").toEqual(["5"]);
      expect(disabledEdges(drawn), "on the first page").toEqual(["first", "previous"]);
      edgeOf(drawn, "last").click();
      drawn.update({});
      expect([said(drawn), disabledEdges(drawn)], "last").toEqual([["15"], ["next", "last"]]);
      edgeOf(drawn, "first").click();
      drawn.update({});
      expect([said(drawn), disabledEdges(drawn)], "first").toEqual([["5"], ["first", "previous"]]);
    },
    status: "holds",
  },
  {
    id: "Pagination.edges.shown",
    says: "the first and last controls show with withEdges, and the previous and next ones unless withControls is false",
    about: "prop withControls",
    fixture: pagination({ total: 2 }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "unless given").toEqual(["Previous page", "1", "2", "Next page"]);
      drawn.update({ withEdges: true });
      expect(drawnIn(drawn), "withEdges").toEqual([
        "First page",
        "Previous page",
        "1",
        "2",
        "Next page",
        "Last page",
      ]);
      drawn.update({ withEdges: false, withControls: false });
      expect(drawnIn(drawn), "withControls={false}").toEqual(["1", "2"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.pages.hidden",
    says: "withPages={false} leaves the edge controls alone, without the pages and without a label",
    about: "prop withPages",
    fixture: pagination({ withPages: false, layout: "responsive" }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "without").toEqual(["Previous page", "Next page"]);
      expect(drawn.all(label), "the label").toHaveLength(0);
      drawn.update({ withPages: true, total: 2 });
      expect(drawnIn(drawn), "with").toEqual(["Previous page", "1", "2", "Next page"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.value.uncontrolled",
    says: "it starts at defaultValue, and a press on a page or an edge moves it and tells onChange the page",
    about: "prop defaultValue",
    fixture: pagination({
      defaultValue: 4,
      withEdges: true,
      onChange: (page: unknown) => calls.push(page),
    }),
    assert: (drawn) => {
      calls.length = 0;
      expect(said(drawn), "at first").toEqual(["4"]);
      const pressed = [
        () => pageOf(drawn, 5),
        () => edgeOf(drawn, "next"),
        () => edgeOf(drawn, "last"),
        () => edgeOf(drawn, "previous"),
        () => edgeOf(drawn, "first"),
      ].map((pick) => {
        pick().click();
        drawn.update({});
        return said(drawn)[0];
      });
      expect(pressed, "shown").toEqual(["5", "6", "10", "9", "1"]);
      expect(calls, "told").toEqual([5, 6, 10, 9, 1]);
      pageOf(drawn, 1).click();
      expect(calls, "a press on the active page").toHaveLength(5);
    },
    status: "holds",
  },
  {
    id: "Pagination.value.controlled",
    says: "a given value stays until the app gives another, and a press only tells onChange",
    about: "prop value",
    fixture: pagination({ value: 4, onChange: (page: unknown) => calls.push(page) }),
    assert: (drawn) => {
      calls.length = 0;
      pageOf(drawn, 5).click();
      drawn.update({});
      expect(said(drawn), "refused").toEqual(["4"]);
      expect(calls, "told").toEqual([5]);
      drawn.update({ value: 5 });
      expect(said(drawn), "taken").toEqual(["5"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.controller.owns",
    says: "a controller owns the state: total, value, defaultValue, siblings, boundaries, startValue and onChange beside it are ignored, and every control asks it",
    about: "prop controller",
    fixture: pagination({
      controller: controllerOf({
        active: 10,
        total: 20,
        startValue: 2,
        range: [2, "dots", 10, 20],
      }),
      total: 3,
      value: 1,
      defaultValue: 2,
      siblings: 0,
      boundaries: 0,
      startValue: 1,
      onChange: hears("prop"),
      withEdges: true,
      layout: "responsive",
    }),
    assert: (drawn) => {
      calls.length = 0;
      expect(drawnIn(drawn), "drawn").toEqual([
        "First page",
        "Previous page",
        "2",
        "dots",
        "10",
        "20",
        "Next page",
        "Last page",
      ]);
      expect([said(drawn), disabledEdges(drawn)], "the page").toEqual([["10"], []]);
      expect(drawn.at(label).textContent, "the label").toBe("Page 10 of 20");
      for (const edge of everyEdge) edgeOf(drawn, edge).click();
      pageOf(drawn, 20).click();
      expect(calls, "asked").toEqual([...everyEdge, 20]);
    },
    status: "holds",
  },
  {
    id: "Pagination.controller.edges",
    says: "the first page of a controller disables first and previous, and its last page next and last",
    about: "prop controller",
    fixture: pagination({
      controller: controllerOf({ active: 2, total: 4, startValue: 2, range: [2, 3, 4] }),
      withEdges: true,
    }),
    assert: (drawn) => {
      expect(disabledEdges(drawn), "on the first page").toEqual(["first", "previous"]);
      drawn.update({
        controller: controllerOf({ active: 4, total: 4, startValue: 2, range: [2, 3, 4] }),
      });
      expect(disabledEdges(drawn), "on the last page").toEqual(["next", "last"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.controller.null",
    says: "null for controller is as none: total and defaultValue give the pages",
    about: "prop controller",
    fixture: pagination({ controller: null, total: 3, defaultValue: 2 }),
    assert: (drawn) => {
      expect(said(drawn), "active").toEqual(["2"]);
      expect(edgeOf(drawn, "next").hasAttribute("disabled"), "next").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Pagination.controller.total",
    says: "a controller with no page renders nothing, and one with a single page hides with hideWithOnePage",
    about: "prop controller",
    fixture: unbuilt("Box", {}, [unbuilt("Pagination", { total: 5 })]),
    assert: ({ root, update }) => {
      update({ controller: controllerOf({ active: 1, total: 0, startValue: 1, range: [1] }) }, 1);
      expect(root.childElementCount, "no page").toBe(0);
      update({ controller: controllerOf({ active: 1, total: 1, startValue: 1, range: [1] }) }, 1);
      expect(root.childElementCount, "one page").toBe(1);
      update({ hideWithOnePage: true }, 1);
      expect(root.childElementCount, "hidden").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Pagination.range.siblings",
    says: "siblings pages show on each side of the active one, one unless given, with dots for each run left out",
    about: "prop siblings",
    fixture: pagination({ total: 20, defaultValue: 10, withControls: false }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "unless given").toEqual("1 dots 9 10 11 dots 20".split(" "));
      drawn.update({ siblings: 2 });
      expect(drawnIn(drawn), "siblings 2").toEqual("1 dots 8 9 10 11 12 dots 20".split(" "));
    },
    status: "holds",
  },
  {
    id: "Pagination.range.boundaries",
    says: "boundaries pages show at each end, one unless given",
    about: "prop boundaries",
    fixture: pagination({ total: 20, defaultValue: 10, withControls: false }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "unless given").toEqual("1 dots 9 10 11 dots 20".split(" "));
      drawn.update({ boundaries: 2 });
      expect(drawnIn(drawn), "boundaries 2").toEqual("1 2 dots 9 10 11 dots 19 20".split(" "));
      drawn.update({ boundaries: 0 });
      expect(drawnIn(drawn), "boundaries 0").toEqual("dots 9 10 11 dots".split(" "));
    },
    status: "holds",
  },
  {
    id: "Pagination.range.keeps-focus",
    says: "a pressed page keeps focus as the pages around it change, for every page of 20",
    about: "prop total",
    fixture: pagination({ total: 20, value: 1, withControls: false }),
    assert: (drawn) => {
      const lost: string[] = [];
      for (let from = 1; from <= 20; from += 1) {
        drawn.update({ value: from });
        for (const text of drawnIn(drawn).filter((each) => each !== "dots")) {
          drawn.update({ value: from });
          const pressed = pageOf(drawn, Number(text));
          pressed.focus();
          drawn.update({ value: Number(text) });
          if (document.activeElement !== pressed || said(drawn)[0] !== text) {
            lost.push(`${from} to ${text}`);
          }
        }
      }
      expect(lost, "presses that lost focus").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Pagination.range.focus-of-a-page-that-goes",
    says: "a focused page that a smaller total takes away gives its focus to the page in its place, or to the last one, and a page that goes without focus gives none",
    about: "prop total",
    fixture: pagination({ total: 20, value: 20 }),
    assert: (drawn) => {
      pageOf(drawn, 20).focus();
      drawn.update({ total: 12, value: 12 });
      expect(document.activeElement, "as many pages").toBe(pageOf(drawn, 12));
      drawn.update({ total: 3, value: 1 });
      expect(document.activeElement, "fewer pages").toBe(pageOf(drawn, 3));
      pageOf(drawn, 3).blur();
      drawn.update({ total: 2 });
      expect(document.activeElement, "no focus").toBe(document.body);
    },
    status: "holds",
  },
  ...everyEdge.map((edge): PaginationEntry => ({
    id: `Pagination.events.${edge}`,
    says: `${handlers[edge]} is called for a press on the ${edge} control alone, before onChange`,
    about: `prop ${handlers[edge]}`,
    fixture: pagination({
      defaultValue: 5,
      withEdges: true,
      [handlers[edge]]: hears(edge),
      onChange: (page: unknown) => calls.push(page),
    }),
    assert: (drawn) => {
      calls.length = 0;
      edgeOf(drawn, edge).click();
      expect(calls, "calls").toEqual([edge, landings[edge]]);
      for (const other of everyEdge.filter((each) => each !== edge)) {
        edgeOf(drawn, other).click();
        drawn.update({});
      }
      expect(calls.filter((each) => each === edge)).toHaveLength(1);
    },
    status: "holds",
  })),
  {
    id: "Pagination.events.change",
    says: "onChange is called once with the page for each press that asks for another page, and not for the active one",
    about: "prop onChange",
    fixture: pagination({ onChange: (page: unknown) => calls.push(page) }),
    assert: (drawn) => {
      calls.length = 0;
      pageOf(drawn, 1).click();
      expect(calls, "the active page").toEqual([]);
      pageOf(drawn, 3).click();
      expect(calls, "another page").toEqual([3]);
    },
    status: "holds",
  },
  {
    id: "Pagination.disabled.every-control",
    says: "disabled disables every control, and a press then changes nothing",
    about: "prop disabled",
    fixture: pagination({ disabled: true, defaultValue: 5, withEdges: true }),
    assert: (drawn) => {
      const controls = () => [...drawn.root.querySelectorAll<HTMLElement>("button")];
      expect(controls().every(isDisabled), "disabled").toBe(true);
      expect(
        controls().every((each) => "disabled" in each.dataset),
        "data-disabled",
      ).toBe(true);
      expect(computed(pageOf(drawn, 5), "opacity"), "opacity").toBe("0.5");
      for (const each of controls()) each.click();
      drawn.update({});
      expect(said(drawn), "the page").toEqual(["5"]);
      drawn.update({ disabled: false });
      expect(controls().some(isDisabled), "enabled again").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.next-previous",
    says: "a focused next or previous control that a press disables gives focus to the active page",
    about: "part control",
    fixture: pagination({ total: 2 }),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({});
      expect(document.activeElement, "next").toBe(pageOf(drawn, 2));
      pressFocused(edgeOf(drawn, "previous"));
      drawn.update({});
      expect(document.activeElement, "previous").toBe(pageOf(drawn, 1));
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.first-last",
    says: "a focused last or first control that a press disables gives focus to the active page",
    about: "part control",
    fixture: pagination({ withEdges: true, defaultValue: 5 }),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "last"));
      drawn.update({});
      expect(document.activeElement, "last").toBe(pageOf(drawn, 10));
      pressFocused(edgeOf(drawn, "first"));
      drawn.update({});
      expect(document.activeElement, "first").toBe(pageOf(drawn, 1));
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.blurred-first",
    says: "the active page takes focus also where the browser blurs the pressed control before the page moves",
    about: "part control",
    fixture: pagination({
      total: 2,
      onNextPage: () => {
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      },
    }),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({});
      expect(document.activeElement, "after the press").toBe(pageOf(drawn, 2));
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.moved-by-the-app",
    says: "focus that the app moved during the press stays where the app put it",
    about: "part control",
    fixture: beside(
      pagination({
        total: 2,
        onNextPage: () => document.querySelector<HTMLElement>('[aria-label="Search"]')?.focus(),
      }),
    ),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({}, 2);
      expect(said(drawn), "the page").toEqual(["2"]);
      expect(document.activeElement, "focus").toBe(drawn.root.querySelector("input"));
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.composed",
    says: "the active page takes focus from an edge control of a composed Pagination.Root too, and the nearest control does where no page shows",
    about: "export PaginationNext",
    fixture: composed({ total: 2 }, [
      unbuilt("Pagination.Previous", {}),
      unbuilt("Pagination.Items", {}),
      unbuilt("Pagination.Next", {}),
    ]),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({});
      expect(document.activeElement, "with pages").toBe(pageOf(drawn, 2));
      edgeOf(drawn, "previous").click();
      drawn.update({ display: "none" }, 2);
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({});
      expect(document.activeElement, "with the pages hidden").toBe(edgeOf(drawn, "previous"));
    },
    status: "holds",
  },
  {
    id: "Pagination.focus.stays",
    says: "a focused control that stays enabled keeps focus, and so does a page while the next control becomes disabled",
    about: "part control",
    fixture: pagination({ value: 2 }),
    assert: (drawn) => {
      const next = edgeOf(drawn, "next");
      next.focus();
      drawn.update({ value: 5 });
      expect(document.activeElement, "next").toBe(next);
      const page = pageOf(drawn, 1);
      page.focus();
      drawn.update({ value: 10 });
      expect(document.activeElement, "a page").toBe(page);
    },
    status: "holds",
  },
  {
    id: "Pagination.items.given",
    says: "getItemProps gives each page its props, whose children take the place of the number",
    about: "prop getItemProps",
    fixture: pagination({
      total: 3,
      withControls: false,
      getItemProps: (page: number) => ({
        "aria-label": `Page ${page}`,
        ...(page === 2 ? { children: "two" } : {}),
      }),
    }),
    assert: (drawn) => {
      const pages = () =>
        drawn.all(control).map((each) => [each.getAttribute("aria-label"), each.textContent]);
      expect(pages(), "given").toEqual([
        ["Page 1", "1"],
        ["Page 2", "two"],
        ["Page 3", "3"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Pagination.items.some",
    says: "a page or an edge for which getItemProps or getControlProps returns nothing keeps the props it has, and a formatLabel that returns nothing leaves the default text",
    about: "prop getItemProps",
    fixture: pagination({
      total: 3,
      layout: "responsive",
      getItemProps: (page: number) => (page === 2 ? { children: "two" } : undefined),
      getControlProps: () => undefined,
      formatLabel: () => undefined,
    }),
    assert: (drawn) => {
      expect(drawnIn(drawn), "pages").toEqual(["Previous page", "1", "two", "3", "Next page"]);
      expect(edgeOf(drawn, "next").localName, "next").toBe("button");
      expect(drawn.at(label).textContent, "label").toBe("Page 1 of 3");
    },
    status: "holds",
  },
  {
    id: "Pagination.items.links",
    says: "getItemProps and getControlProps can make every control a link, and one that leads nowhere is aria-disabled",
    about: "prop getItemProps",
    fixture: pagination({
      total: 3,
      getItemProps: (page: number) => ({ component: "a", href: `#page-${page}` }),
      getControlProps: (edge: string) => ({ component: "a", href: `#${edge}` }),
    }),
    assert: (drawn) => {
      const links = () => [...drawn.root.querySelectorAll("a")];
      expect(
        links().map((each) => each.getAttribute("href")),
        "hrefs",
      ).toEqual(["#previous", "#page-1", "#page-2", "#page-3", "#next"]);
      const previous = edgeOf(drawn, "previous");
      expect(previous.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(previous.hasAttribute("disabled"), "disabled").toBe(false);
      expect(
        previous.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })),
        "led",
      ).toBe(false);
      const last = links()[3];
      last.focus();
      last.addEventListener("click", (event) => event.preventDefault());
      last.click();
      drawn.update({});
      expect(said(drawn), "a page pressed").toEqual(["3"]);
      expect(edgeOf(drawn, "next").getAttribute("aria-disabled"), "next").toBe("true");
    },
    status: "holds",
  },
  {
    id: "Pagination.items.own-click",
    says: "an onClick given to a control takes the place of the move",
    about: "prop getControlProps",
    fixture: pagination({
      getControlProps: () => ({ onClick: hears("own") }),
      onChange: hears("changed"),
    }),
    assert: (drawn) => {
      calls.length = 0;
      edgeOf(drawn, "next").click();
      drawn.update({});
      expect(calls, "calls").toEqual(["own"]);
      expect(said(drawn), "the page").toEqual(["1"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.edges.given-disabled",
    says: "a disabled given to an edge control replaces its own, and disabled on the pagination still wins",
    about: "prop getControlProps",
    fixture: pagination({ getControlProps: () => ({ disabled: false }) }),
    assert: (drawn) => {
      expect(isDisabled(edgeOf(drawn, "previous")), "disabled={false}").toBe(false);
      drawn.update({ getControlProps: () => ({ disabled: true }) });
      expect(isDisabled(edgeOf(drawn, "next")), "disabled").toBe(true);
      drawn.update({ getControlProps: () => ({ disabled: false }), disabled: true });
      expect(isDisabled(edgeOf(drawn, "next")), "all disabled").toBe(true);
    },
    status: "holds",
  },
  ...everyEdge.map((edge): PaginationEntry => ({
    id: `Pagination.icons.${edge}`,
    says: `${edge}Icon draws in the ${edge} control in place of its own icon, which comes back without it`,
    about: `prop ${edge}Icon`,
    fixture: pagination({ withEdges: true }),
    assert: (drawn) => {
      expect(edgeOf(drawn, edge).querySelectorAll("svg"), "its own").toHaveLength(1);
      drawn.update({ [`${edge}Icon`]: "x" });
      expect(edgeOf(drawn, edge).textContent, "given").toBe("x");
      expect(edgeOf(drawn, edge).querySelectorAll("svg"), "no icon beside it").toHaveLength(0);
      drawn.update({ [`${edge}Icon`]: undefined });
      expect(edgeOf(drawn, edge).querySelectorAll("svg"), "without it").toHaveLength(1);
    },
    status: "holds",
  })),
  {
    id: "Pagination.icons.dots",
    says: "dotsIcon draws each run of dots: text once for each, and a function called for each",
    about: "prop dotsIcon",
    fixture: pagination({ defaultValue: 5 }),
    assert: ({ all, update }) => {
      const drawn = () => all(dots).map((each) => each.textContent || each.innerHTML.slice(0, 4));
      expect(drawn(), "its own").toEqual(["<svg", "<svg"]);
      update({ dotsIcon: "…" });
      expect(drawn(), "text").toEqual(["…", "…"]);
      let made = 0;
      update({ dotsIcon: () => `run ${(made += 1)}` });
      expect(drawn(), "a function").toEqual(["run 1", "run 2"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.icons.right-to-left",
    says: "the icons of the edge controls are mirrored in right-to-left text, given ones too, and the dots are not",
    about: "prop nextIcon",
    fixture: pagination({ withEdges: true, nextIcon: "x", defaultValue: 5, dir: "rtl" }),
    assert: (drawn) => {
      const turned = () =>
        everyEdge.map((edge) =>
          computed(found(edgeOf(drawn, edge).firstElementChild, "icon"), "transform"),
        );
      expect(turned(), "rtl").toEqual(everyEdge.map(() => "matrix(-1, 0, 0, 1, 0, 0)"));
      expect(computed(drawn.at(dots), "transform"), "the dots").toBe("none");
      drawn.update({ dir: "ltr" });
      expect(turned(), "ltr").toEqual(everyEdge.map(() => "none"));
    },
    status: "holds",
  },
  {
    id: "Pagination.gap.group",
    says: "gap is the space between the controls, 4 pixels unless given",
    about: "prop gap",
    fixture: pagination({ total: 3 }),
    assert: (drawn) => {
      const space = () =>
        pageOf(drawn, 2).getBoundingClientRect().left -
        pageOf(drawn, 1).getBoundingClientRect().right;
      expect(space(), "unless given").toBeCloseTo(4, 2);
      drawn.update({ gap: 20 });
      expect(space(), "20").toBeCloseTo(20, 2);
    },
    status: "holds",
  },
  {
    id: "Pagination.size.named",
    says: "size sets the height and the least width of every control and of the dots, and the size of the text",
    about: "prop size",
    fixture: pagination({ defaultValue: 5 }),
    assert: (drawn) => {
      const measured = () =>
        [pageOf(drawn, 5), edgeOf(drawn, "next"), drawn.at(dots)].map((each) => {
          const { width, height } = each.getBoundingClientRect();
          return [Math.round(width), Math.round(height)];
        });
      for (const size of ["xs", "sm", "md", "lg", "xl"] as const) {
        drawn.update({ size });
        const side = [sizes[size], sizes[size]];
        expect(measured(), size).toEqual([side, side, side]);
        expect(computed(pageOf(drawn, 5), "font-size"), `${size}: text`).toBe(fontSizes[size]);
        expect(drawn.root.dataset.size, "data-size").toBe(size);
      }
      drawn.update({ size: 60 });
      expect(measured(), "60").toEqual([
        [60, 60],
        [60, 60],
        [60, 60],
      ]);
      drawn.update({ size: "3rem" });
      expect(measured()[0], "3rem").toEqual([48, 48]);
    },
    status: "holds",
  },
  {
    id: "Pagination.size.input",
    says: "an input-* size is as high as an Input of that size",
    about: "prop size",
    fixture: unbuilt("Box", {}, [unbuilt("Pagination", { total: 3 }), unbuilt("Input", {})]),
    assert: (drawn) => {
      for (const size of ["xs", "sm", "md", "lg", "xl"]) {
        drawn.update({ size: `input-${size}` }, 1);
        drawn.update({ size }, 2);
        expect(pageOf(drawn, 1).getBoundingClientRect().height, size).toBe(
          drawn.at({ of: "Input", part: "input" }).getBoundingClientRect().height,
        );
      }
    },
    status: "holds",
  },
  {
    id: "Pagination.size.target",
    says: "a control smaller than 24 pixels takes presses in 24 by 24, and the drawing keeps its size",
    about: "variable --pagination-control-size",
    fixture: pagination({ size: "xs", total: 3, m: 10 }),
    assert: (drawn) => {
      const page = pageOf(drawn, 2);
      const { bottom, height, left, width } = page.getBoundingClientRect();
      expect(height, "drawn").toBeCloseTo(22, 2);
      expect(document.elementFromPoint(left + width / 2, bottom + 0.5), "below it").toBe(page);
    },
    status: "holds",
  },
  {
    id: "Pagination.radius.given",
    says: "radius rounds the controls, by a key of the scale or a number",
    about: "prop radius",
    fixture: pagination({ radius: "sm" }),
    assert: (drawn) => {
      const corner = () => computed(pageOf(drawn, 1), "border-top-left-radius");
      expect(corner(), "sm").toBe("4px");
      drawn.update({ radius: 7 });
      expect(corner(), "7").toBe("7px");
    },
    status: "holds",
  },
  {
    id: "Pagination.color.active",
    says: "color paints the active page alone, with a text colour that contrasts, and the active page is neutral without it",
    about: "prop color",
    fixture: composed({ color: "#ffff00" }, [
      unbuilt("Pagination.Control", { active: true, style: { transition: "none" } }, "1"),
      unbuilt("Pagination.Control", { style: { transition: "none" } }, "2"),
    ]),
    assert: ({ all, update }) => {
      const [active, other] = all(control);
      const [text] = [active].map(textOf);
      expect(backgroundOf(active), "the active page").toBe("rgb(255, 255, 0)");
      expect(backgroundOf(other), "another page").toBe("rgba(0, 0, 0, 0)");
      update({ color: "#000080" });
      expect(textOf(active), "the text on a dark colour").not.toBe(text);
      update({ color: undefined });
      expect([backgroundOf(other), "rgb(0, 0, 128)"], "without color").not.toContain(
        backgroundOf(active),
      );
      expect(textOf(active), "its text").toBe(textOf(other));
    },
    status: "holds",
  },
  {
    id: "Pagination.color.forced",
    says: "with forced colours, which drop its background, a border of two pixels in the system's highlight marks the active page and no other, with a color too",
    about: "part control",
    fixture: pagination({ total: 3, defaultValue: 2, withControls: false }),
    media: { forcedColors: true },
    assert: ({ all, root, update }) => {
      const marked = ["none", `2px ${painted(root, "Highlight")}`, "none"];
      const borders = () =>
        all(control).map((each) =>
          computed(each, "border-top-style") === "none"
            ? "none"
            : `${computed(each, "border-top-width")} ${computed(each, "border-top-color")}`,
        );
      expect(borders(), "neutral").toEqual(marked);
      update({ color: "yellow" });
      expect(borders(), "with a color").toEqual(marked);
    },
    status: "holds",
  },
  {
    id: "Pagination.color.auto-contrast",
    says: "autoContrast={false} makes the text on a light colour white",
    about: "prop autoContrast",
    fixture: composed({ color: "#ffff00", autoContrast: false }, [
      unbuilt("Pagination.Control", { active: true }, "1"),
    ]),
    assert: ({ at, update }) => {
      expect(textOf(at(control)), "off").toBe("rgb(255, 255, 255)");
      update({ autoContrast: true });
      expect(textOf(at(control)), "on").not.toBe("rgb(255, 255, 255)");
    },
    status: "holds",
  },
  ...setByAnApp.map(([variable, value, property]): PaginationEntry => ({
    id: `Pagination.variables.${variable.slice("--pagination-".length)}`,
    says: `${variable} given in the root's style sets the ${property} of the active page`,
    about: `variable ${variable}`,
    fixture: composed({ style: { [variable]: value } }, [
      unbuilt("Pagination.Control", { active: true, style: { transition: "none" } }, "1"),
    ]),
    assert: ({ at }) => {
      expect(computed(at(control), property), property).toBe(value);
    },
    status: "holds",
  })),
  ...everyEdge.map((edge): PaginationEntry => {
    const name = edgeMembers[edge];
    return {
      id: `Pagination.composed.${edge}`,
      says: `a Pagination.${name} in a Pagination.Root moves its page, and is disabled where it leads nowhere`,
      about: `export Pagination${name}`,
      fixture: composed({ defaultValue: 5 }, [
        unbuilt(`Pagination.${name}`, {}),
        unbuilt("Pagination.Items", {}),
      ]),
      assert: (drawn) => {
        expect(isDisabled(edgeOf(drawn, edge)), "between").toBe(false);
        edgeOf(drawn, edge).click();
        drawn.update({});
        expect(said(drawn), "after a press").toEqual([String(landings[edge])]);
        pageOf(drawn, edge === "first" || edge === "previous" ? 1 : 10).click();
        drawn.update({});
        expect(isDisabled(edgeOf(drawn, edge)), "at its end").toBe(true);
      },
      status: "holds",
    };
  }),
  {
    id: "Pagination.composed.items",
    says: "Pagination.Items renders a control for each page and dots between them, and its dotsIcon",
    about: "export PaginationItems",
    fixture: composed({ defaultValue: 5 }, [unbuilt("Pagination.Items", {})]),
    assert: (drawn) => {
      expect(drawnIn(drawn), "drawn").toEqual("1 dots 4 5 6 dots 10".split(" "));
      drawn.update({ dotsIcon: "…" }, 1);
      expect(drawnIn(drawn), "dotsIcon").toEqual("1 … 4 5 6 … 10".split(" "));
    },
    status: "holds",
  },
  {
    id: "Pagination.control.padding",
    says: "a Pagination.Control has room at its sides, a quarter of the size, unless withPadding is false",
    about: "export PaginationControl",
    fixture: composed({}, [unbuilt("Pagination.Control", {}, "100")]),
    assert: ({ at, update }) => {
      const room = () => computed(at(control), "padding-left");
      expect([room(), "withPadding" in at(control).dataset], "unless given").toEqual(["8px", true]);
      update({ withPadding: false }, 1);
      expect([room(), "withPadding" in at(control).dataset], "without").toEqual(["0px", false]);
    },
    status: "holds",
  },
  {
    id: "Pagination.control.standalone",
    says: "a Pagination.Control writes data-active for active, is disabled by disabled, and calls its own onClick",
    about: "export PaginationControl",
    fixture: composed({}, [unbuilt("Pagination.Control", { onClick: hears("click") }, "Jump")]),
    assert: ({ at, update }) => {
      calls.length = 0;
      at(control).click();
      expect([at(control).textContent, ...calls], "pressed").toEqual(["Jump", "click"]);
      update({ active: true }, 1);
      expect("active" in at(control).dataset, "active").toBe(true);
      update({ disabled: true }, 1);
      at(control).click();
      expect([isDisabled(at(control)), calls.length], "disabled").toEqual([true, 1]);
    },
    status: "holds",
  },
  {
    id: "Pagination.accessibility.given-undefined",
    says: "an aria-label, aria-current or aria-hidden given as undefined leaves the control's own, and a written one replaces it, as a prop or in attributes",
    about: "prop getControlProps",
    fixture: composed({ defaultValue: 5 }, [
      unbuilt("Pagination.Control", { active: true, "aria-current": undefined }, "5"),
      unbuilt("Pagination.Next", { "aria-label": undefined }),
      unbuilt("Pagination.Dots", { "aria-hidden": undefined }),
    ]),
    assert: ({ at, update }) => {
      const next = { of: "Pagination.Next", part: "root" } as const;
      const written = () => [
        at(next).getAttribute("aria-label"),
        at(control).getAttribute("aria-current"),
        at(dots).getAttribute("aria-hidden"),
      ];
      expect(written(), "undefined").toEqual(["Next page", "page", "true"]);
      update({ attributes: { root: { "aria-label": "Older" } } }, 2);
      update({ attributes: { root: { "aria-current": "step" } } }, 1);
      update({ attributes: { root: { "aria-hidden": "false" } } }, 3);
      expect(written(), "in attributes").toEqual(["Older", "step", "false"]);
      update({ "aria-label": "Newer" }, 2);
      update({ "aria-current": "true" }, 1);
      update({ "aria-hidden": "true" }, 3);
      expect(written(), "as props").toEqual(["Newer", "true", "true"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.items.given-undefined",
    says: "undefined given by getItemProps and getControlProps leaves aria-current, the page numbers, the names and what each edge disables",
    about: "prop getItemProps",
    fixture: pagination({
      getItemProps: () => ({ "aria-current": undefined, children: undefined }),
      getControlProps: () => ({ "aria-label": undefined, disabled: undefined }),
    }),
    assert: (drawn) => {
      expect(said(drawn), "aria-current").toEqual(["1"]);
      expect(disabledEdges(drawn, ["previous", "next"]), "disabled").toEqual(["previous"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.control.display",
    says: "a control keeps its size and its content in the middle under any flex or grid display",
    about: "export PaginationControl",
    fixture: composed({}, [unbuilt("Pagination.Control", { w: 90 }, [unbuilt("Box", {}, "1")])]),
    assert: ({ at, update }) => {
      const middle = (element: Element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return [left + width / 2, top + height / 2].map(Math.round);
      };
      for (const display of [undefined, "inline-flex", "grid", "inline-grid"]) {
        update({ display }, 1);
        const drawn = found(at(control).firstElementChild, "content");
        expect(middle(drawn), `display ${display}`).toEqual(middle(at(control)));
        expect(at(control).getBoundingClientRect().height, `${display}: height`).toBe(32);
      }
    },
    status: "holds",
  },
  {
    id: "Pagination.dots.icon",
    says: "a Pagination.Dots draws its icon, or the one it is given, and takes attributes",
    about: "export PaginationDots",
    fixture: composed({}, [unbuilt("Pagination.Dots", { title: "Pages left out" })]),
    assert: ({ at, update }) => {
      expect(at(dots).querySelectorAll("svg"), "its own").toHaveLength(1);
      expect(at(dots).title, "title").toBe("Pages left out");
      update({ icon: "~" }, 1);
      expect(at(dots).textContent, "given").toBe("~");
    },
    status: "holds",
  },
  {
    id: "Pagination.layout.data",
    says: "layout=responsive writes data-layout on the root, beside a given mod, and draws the label",
    about: "prop layout",
    fixture: pagination({ layout: "responsive", mod: { tone: "quiet" } }),
    assert: ({ root, all, update }) => {
      expect([root.dataset.layout, root.dataset.tone], "data").toEqual(["responsive", "quiet"]);
      expect(all(label), "the label").toHaveLength(1);
      update({ layout: undefined });
      expect("layout" in root.dataset, "unless given").toBe(false);
      expect(all(label), "no label").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Pagination.layout.narrow",
    says: "up to 400 pixels wide a responsive pagination shows its label in place of the pages, and the pages above that",
    about: "part items",
    fixture: pagination({ layout: "responsive", w: 400 }),
    assert: ({ at, update }) => {
      const shown = () => [items, label].map((part) => computed(at(part), "display"));
      expect(shown(), "400").toEqual(["none", "flex"]);
      update({ w: 401 });
      expect(shown(), "401").toEqual(["contents", "none"]);
      update({ w: 200, layout: "default" });
      expect(computed(at(items), "display"), "the default layout at 200").toBe("contents");
    },
    status: "holds",
  },
  {
    id: "Pagination.layout.composed",
    says: "a composed Pagination.Root with layout=responsive swaps its own Items and Label",
    about: "export PaginationLabel",
    fixture: composed({ layout: "responsive", w: 300 }, [
      unbuilt("Pagination.Items", {}),
      unbuilt("Pagination.Label", {}),
    ]),
    assert: ({ at, update }) => {
      const shown = () => [items, label].map((part) => computed(at(part), "display"));
      expect(shown(), "300").toEqual(["none", "flex"]);
      update({ w: 500 });
      expect(shown(), "500").toEqual(["contents", "none"]);
    },
    status: "holds",
  },
  {
    id: "Pagination.layout.narrow-focus",
    says: "where the label shows, a press that disables the focused control gives focus to the nearest enabled one",
    about: "prop layout",
    fixture: pagination({ layout: "responsive", w: 300, total: 2 }),
    assert: (drawn) => {
      pressFocused(edgeOf(drawn, "next"));
      drawn.update({});
      expect(document.activeElement, "after the press").toBe(edgeOf(drawn, "previous"));
    },
    status: "holds",
  },
  {
    id: "Pagination.label.text",
    says: "the label reads Page 1 of 10, follows the page, and formatLabel gives another text",
    about: "prop formatLabel",
    fixture: pagination({ layout: "responsive" }),
    assert: (drawn) => {
      const text = () => drawn.at(label).textContent;
      expect(text(), "at first").toBe("Page 1 of 10");
      edgeOf(drawn, "next").click();
      drawn.update({});
      expect(text(), "after a press").toBe("Page 2 of 10");
      drawn.update({
        formatLabel: ({ page, totalPages }: { page: number; totalPages: number }) =>
          `${page} / ${totalPages}`,
      });
      expect(text(), "given").toBe("2 / 10");
    },
    status: "holds",
  },
  {
    id: "Pagination.statics.members",
    says: "Pagination carries its members, the components the library exports",
    about: "export PaginationRoot",
    fixture: pagination(),
    assert: ({ exports }) => {
      for (const name of reference.exports) {
        const member = name.slice("Pagination".length);
        expect(Reflect.get(Object(exports["Pagination"]), member), member).toBe(exports[name]);
      }
    },
    status: "holds",
  },
  {
    id: "Pagination.theme.active-class",
    says: "a theme's activeClassName is on the controls in place of the movement of a press, and on no disabled one, and an empty one leaves the movement out",
    about: "every part",
    fixture: unbuilt("OsechiProvider", { theme: { activeClassName: "own-active" } }, [
      unbuilt("Box", {}, [
        unbuilt("Pagination.Root", { total: 2 }, [
          unbuilt("Pagination.Control", {}, "1"),
          unbuilt("Pagination.Control", { disabled: true }, "2"),
          unbuilt("Pagination.Previous", {}),
          unbuilt("Pagination.Next", { icon: "next" }),
        ]),
      ]),
    ]),
    assert: ({ container, update }) => {
      const held = () =>
        [...container.querySelectorAll(".own-active")].map((element) => element.textContent);
      expect(held()).toEqual(["1", "next"]);
      const pressed = container.querySelector(".own-active") ?? container;
      update({ theme: { activeClassName: "" } });
      expect(held(), "an empty class").toEqual([]);
      const still = pressed.classList.length;
      update({ theme: {} });
      expect(pressed.classList.length, "the movement adds a class").toBeGreaterThan(still);
    },
    status: "holds",
  },
];

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const aMember = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { polymorphic: _polymorphic, ...aControl } = aMember;

const memberStatuses = {
  ...statuses,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const members = [
  "PaginationFirst",
  "PaginationPrevious",
  "PaginationControl",
  "PaginationDots",
  "PaginationItems",
  "PaginationLabel",
  "PaginationNext",
  "PaginationLast",
] as const;

type Member = (typeof members)[number];

const parted = (root: Props): Fixture =>
  unbuilt(
    "PaginationRoot",
    { total: 10, defaultValue: 5, ...root },
    members.map((name) => unbuilt(name, {}, ...(name === "PaginationControl" ? ["Jump"] : []))),
  );

const parts = ["root", "control", "dots", "items", "label"];

const staticClasses = (component: ComponentName, id: ContractId): MemberEntry => ({
  id,
  says: `${component}: ${component}.classes maps the root and each part to their stable classes`,
  about: "every part",
  fixture: parted({}),
  assert: ({ exports, classOf }) => {
    expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
      Object.fromEntries(parts.map((part) => [part, classOf({ of: component, part })])),
    );
  },
  status: "holds",
});

const whole = memberSuite({
  component: "Pagination",
  id: (area) => `Pagination.${area}` as ContractId,
  reference,
  fixture: (props) => pagination({ defaultValue: 5, layout: "responsive", ...props }),
  statuses,
}).filter(({ id }) => id !== "Pagination.statics.classes");

const compound = memberSuite({
  component: "PaginationRoot",
  id: (area) => `Pagination.compound-${area}` as ContractId,
  reference,
  fixture: (props) => parted(props),
  statuses,
});

const controls = [
  "PaginationControl",
  "PaginationFirst",
  "PaginationPrevious",
  "PaginationNext",
  "PaginationLast",
] as const satisfies readonly Member[];

const isControl = (name: Member): boolean => controls.some((each) => each === name);

function memberEntries(name: Member): MemberEntry[] {
  const short = name.slice("Pagination".length);
  const part = short.toLowerCase();
  const id = (area: string) => `Pagination.${part}-${area}` as ContractId;
  const shown = (props: Props): Fixture =>
    unbuilt(
      "PaginationRoot",
      name === "PaginationLabel"
        ? { total: 10, layout: "responsive", w: 300 }
        : { total: 10, defaultValue: 5, size: "lg" },
      [unbuilt(name, props, ...(name === "PaginationControl" ? ["Jump"] : []))],
    );
  const suite = isControl(name)
    ? memberSuite({
        component: name,
        id,
        reference:
          name === "PaginationControl" ? aControl : { ...aControl, parts: ["root", "icon"] },
        fixture: shown,
        statuses: { ...memberStatuses, renderRoot: "holds" },
      })
    : memberSuite({
        component: name,
        id,
        reference: { ...aMember, stateFromTheSdk: true },
        fixture: shown,
        statuses: memberStatuses,
      });
  return [
    ...suite.map((entry) => onMember(name, [name], entry)),
    outsideItsRoot(name, `Pagination.${short}`, "Pagination.Root", id("context.outside")),
  ];
}

const unstyledMembers: MemberEntry = {
  id: "Pagination.unstyled.members",
  says: "PaginationRoot: unstyled takes the look off every part",
  about: "every part",
  fixture: parted({ unstyled: true }),
  assert: ({ at }) => {
    const heights = [control, dots, label].map((part) => computed(at(part), "min-width"));
    expect(new Set(heights).has("32px"), "the size").toBe(false);
    expect(computed(at(items), "display"), "the items").toBe("block");
    expect(computed(at(control), "border-top-width"), "the browser's own button").not.toBe("0px");
  },
  status: "holds",
};

export const paginationSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...whole,
    staticClasses("Pagination", "Pagination.statics.classes"),
    ...compound,
    ...members.flatMap(memberEntries),
    unstyledMembers,
  ],
};
