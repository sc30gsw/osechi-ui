import { expect } from "vite-plus/test";
import {
  backgroundOf,
  computed,
  pixelsInRem,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { tableMembers } from "#/spec/table-members.ts";
import {
  body,
  cell,
  cropRows,
  foot,
  garden,
  head,
  heading,
  row,
  table,
} from "#/spec/table-fixtures.ts";

const reference = {
  props: [
    "layout",
    "captionSide",
    "borderColor",
    "withTableBorder",
    "withColumnBorders",
    "withRowBorders",
    "horizontalSpacing",
    "verticalSpacing",
    "striped",
    "stripedColor",
    "highlightOnHover",
    "highlightOnHoverColor",
    "data",
    "stickyHeader",
    "stickyHeaderOffset",
    "tabularNums",
    "variant",
  ],
  parts: ["root", "thead", "tbody", "tfoot", "tr", "th", "td", "caption"],
  variables: [
    "--table-layout",
    "--table-border-color",
    "--table-caption-side",
    "--table-horizontal-spacing",
    "--table-vertical-spacing",
    "--table-striped-color",
    "--table-highlight-on-hover-color",
    "--table-sticky-header-offset",
  ],
  exports: [
    "Table.Thead",
    "Table.Tbody",
    "Table.Tfoot",
    "Table.Tr",
    "Table.Th",
    "Table.Td",
    "Table.Caption",
    "Table.ScrollContainer",
    "Table.DataRenderer",
  ],
  polymorphic: false,
} as const satisfies Reference;

type TableEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;
const clear = "rgba(0, 0, 0, 0)";

const rowsOf = ({ root }: Rendered) => [...root.querySelectorAll<HTMLElement>("tbody > tr")];
const cellsOf = (parent: Element) => [...parent.querySelectorAll<HTMLElement>("th, td")];
const fills = (rendered: Rendered) => rowsOf(rendered).map(backgroundOf);
const has = (elements: readonly Element[], attribute: string) =>
  elements.map((each) => each.getAttribute(attribute));
const topLines = (rows: readonly HTMLElement[]) =>
  rows.map((each) =>
    computed(each.querySelector<HTMLElement>("th, td") as HTMLElement, "border-top-width"),
  );
const sideLines = (parent: Element) =>
  cellsOf(parent).map((each) => {
    const line = getComputedStyle(each, "::before");
    return line.content === "none"
      ? "none"
      : `${line.borderInlineStartWidth} ${line.borderInlineEndWidth}`;
  });

const small = (testId: string) =>
  table({ striped: true, stickyHeader: true, "data-testid": testId }, [
    head(row([heading("Crop")])),
    body(row([heading("Basil"), cell("60")]), row([cell("Mint"), cell("90")])),
  ]);

const unlined = (testId: string) =>
  table({ variant: "vertical", withRowBorders: false, "data-testid": testId }, [
    body(row([heading("Basil"), cell("60")]), unbuilt("TableTr", { unstyled: true }, [cell("90")])),
  ]);

const entries: readonly TableEntry[] = [
  {
    id: "Table.elements.kinds",
    says: "the parts are a table, a caption, a thead, a tbody, a tfoot, rows, headings and cells",
    about: "every part",
    fixture: garden(),
    assert: ({ root, at }) => {
      const kinds = ["thead", "tbody", "tfoot", "tr", "th", "td", "caption"];
      expect(root.localName, "the root").toBe("table");
      expect(
        kinds.map((part) => at({ part }).localName),
        "the parts",
      ).toEqual(kinds);
    },
    status: "holds",
  },
  {
    id: "Table.elements.violations",
    says: "a table with a caption, headings and a footer has no accessibility violations",
    about: "every part",
    fixture: garden({ withTableBorder: true, withColumnBorders: true, tabularNums: true }),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Table.layout.value",
    says: "layout is the table-layout of the table, auto unless given",
    about: "prop layout",
    fixture: garden(),
    assert: ({ root, update }) => {
      expect(computed(root, "table-layout"), "unset").toBe("auto");
      update({ layout: "fixed" });
      expect(computed(root, "table-layout"), "fixed").toBe("fixed");
      expect(computed(root, "--table-layout"), "the variable").toBe("fixed");
    },
    status: "holds",
  },
  {
    id: "Table.layout.variable",
    says: "--table-layout given in a style lays the table out",
    about: "variable --table-layout",
    fixture: garden({ style: { "--table-layout": "fixed" } }),
    assert: ({ root }) => {
      expect(computed(root, "table-layout"), "table-layout").toBe("fixed");
    },
    status: "holds",
  },
  {
    id: "Table.caption.side",
    says: "the caption is under the table, or over it with captionSide top, and writes the side to data-side",
    about: "prop captionSide",
    fixture: garden(),
    assert: ({ at, update }) => {
      const under = () =>
        at({ part: "caption" }).getBoundingClientRect().top >
        at({ part: "tfoot" }).getBoundingClientRect().top;
      expect([under(), at({ part: "caption" }).dataset.side], "unset").toEqual([true, "bottom"]);
      update({ captionSide: "top" });
      expect([under(), at({ part: "caption" }).dataset.side], "top").toEqual([false, "top"]);
    },
    status: "holds",
  },
  {
    id: "Table.caption.variable",
    says: "--table-caption-side is on the table with the side in it",
    about: "variable --table-caption-side",
    fixture: garden({ captionSide: "top" }),
    assert: ({ root }) => {
      expect(computed(root, "--table-caption-side"), "the variable").toBe("top");
    },
    status: "holds",
  },
  {
    id: "Table.border-color.value",
    says: "borderColor colours the line around the table, the lines between its rows and those between its columns, by a palette, its shade or a CSS colour",
    about: "prop borderColor",
    fixture: garden({ borderColor: salmon, withTableBorder: true, withColumnBorders: true }),
    assert: ({ root, update }) => {
      const drawn = () => {
        const last = cellsOf(root.querySelectorAll("tbody > tr")[1] as Element)[1] as HTMLElement;
        return [
          computed(root, "border-top-color"),
          computed(last, "border-top-color"),
          getComputedStyle(last, "::before").borderInlineStartColor,
        ];
      };
      expect(drawn(), "a CSS colour").toEqual([salmon, salmon, salmon]);
      update({ borderColor: "green" });
      const palette = drawn();
      expect(new Set(palette).size, "one colour").toBe(1);
      expect(palette, "a palette").not.toContain(salmon);
      update({ borderColor: "green.6" });
      expect(drawn(), "its shade 6").toEqual(palette);
    },
    status: "holds",
  },
  {
    id: "Table.border-color.variable",
    says: "--table-border-color given in a style colours the lines",
    about: "variable --table-border-color",
    fixture: garden({ style: { "--table-border-color": salmon }, withTableBorder: true }),
    assert: ({ root }) => {
      expect(computed(root, "border-top-color"), "the line around").toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Table.with-table-border.toggle",
    says: "withTableBorder draws a line around the table and writes data-with-table-border, and there is none without it",
    about: "prop withTableBorder",
    fixture: garden(),
    assert: ({ root, update }) => {
      const drawn = () => [
        computed(root, "border-top-width"),
        root.hasAttribute("data-with-table-border"),
      ];
      expect(drawn(), "unset").toEqual(["0px", false]);
      update({ withTableBorder: true });
      expect(drawn(), "withTableBorder").toEqual(["1px", true]);
    },
    status: "holds",
  },
  {
    id: "Table.with-table-border.corners",
    says: "with variant transparent a filled cell in a corner stays inside the rounded line around the table",
    about: "prop withTableBorder",
    fixture: table({ withTableBorder: true, variant: "transparent" }, [
      body(row([heading("Crop"), cell("Basil")])),
    ]),
    assert: ({ root, at }) => {
      const outer = root.getBoundingClientRect();
      const inner = at({ part: "th" }).getBoundingClientRect();
      const radius = Number.parseFloat(computed(root, "border-top-left-radius"));
      const [across, down] = [inner.left - outer.left, inner.top - outer.top];
      expect(Math.hypot(radius - across, radius - down), "the corner").toBeLessThanOrEqual(radius);
    },
    status: "holds",
  },
  {
    id: "Table.with-column-borders.toggle",
    says: "withColumnBorders draws a line before each cell but the first, in the header, the body and the footer, and writes data-with-column-border on each cell",
    about: "prop withColumnBorders",
    fixture: garden(),
    assert: ({ root, all, update }) => {
      const written = () => [
        ...new Set(
          [...all({ part: "th" }), ...all({ part: "td" })].map((each) =>
            each.hasAttribute("data-with-column-border"),
          ),
        ),
      ];
      const lines = () => [...root.querySelectorAll("tr")].map(sideLines);
      expect(written(), "unset").toEqual([false]);
      expect(new Set(lines().flat()), "no lines").toEqual(new Set(["none"]));
      update({ withColumnBorders: true });
      expect(written(), "withColumnBorders").toEqual([true]);
      expect(new Set(lines().map(String)), "lines").toEqual(new Set(["0px 0px,1px 0px"]));
    },
    status: "holds",
  },
  {
    id: "Table.with-column-borders.short-line",
    says: "without withColumnBorders a short line parts the headings of the header, and none is in the body or the footer",
    about: "prop withColumnBorders",
    fixture: table({}, [
      head(row([heading("Crop"), heading("Days")])),
      body(row([heading("Basil"), heading("60")])),
      foot(row([heading("Crops"), heading("3")])),
    ]),
    assert: ({ root, update }) => {
      const shortLines = () =>
        [...root.querySelectorAll("tr")].map((each) =>
          cellsOf(each).map((one) => {
            const line = getComputedStyle(one, "::after");
            return line.content === "none" ? "none" : line.height;
          }),
        );
      const [header, ...others] = shortLines();
      expect(header, "the header").toEqual(["none", "16px"]);
      expect(new Set(others.flat()), "the body and the footer").toEqual(new Set(["none"]));
      update({ withColumnBorders: true });
      expect(new Set(shortLines().flat()), "withColumnBorders").toEqual(new Set(["none"]));
    },
    status: "holds",
  },
  {
    id: "Table.with-column-borders.row-span",
    says: "a cell over two rows has the line after it on both, though the second row has no cell before the next one",
    about: "prop withColumnBorders",
    fixture: table({ withColumnBorders: true }, [
      body(row([cell("North", { rowspan: 2 }), cell("Basil")]), row([cell("Mint")])),
    ]),
    assert: (rendered) => {
      expect(rowsOf(rendered).map(sideLines), "lines").toEqual([
        ["0px 1px", "1px 0px"],
        ["0px 0px"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Table.with-column-borders.right-to-left",
    says: "in a right-to-left page the line of a cell is at its right",
    about: "prop withColumnBorders",
    fixture: { ...garden({ withColumnBorders: true }), pageDir: "rtl" },
    assert: ({ all }) => {
      const line = getComputedStyle(all({ part: "td" })[1] as HTMLElement, "::before");
      expect([line.borderRightWidth, line.borderLeftWidth], "right, left").toEqual(["1px", "0px"]);
    },
    status: "holds",
  },
  {
    id: "Table.with-row-borders.toggle",
    says: "a line is between the rows of the body, and over the footer with variant transparent, unless withRowBorders is false, and the rows write data-with-row-border",
    about: "prop withRowBorders",
    fixture: garden(),
    assert: (rendered) => {
      const { root, all, update } = rendered;
      const lines = () => topLines([...root.querySelectorAll("tr")]);
      const written = () => new Set(has(all({ part: "tr" }), "data-with-row-border"));
      expect(lines(), "head, three rows, foot").toEqual(["0px", "0px", "1px", "1px", "0px"]);
      update({ variant: "transparent" });
      expect(lines(), "transparent").toEqual(["0px", "0px", "1px", "1px", "1px"]);
      expect(written(), "unset").toEqual(new Set([""]));
      update({ withRowBorders: false });
      expect(new Set(lines()), "withRowBorders={false}").toEqual(new Set(["0px"]));
      expect(written(), "withRowBorders={false}").toEqual(new Set([null]));
    },
    status: "holds",
  },
  {
    id: "Table.horizontal-spacing.value",
    says: "horizontalSpacing is the space at both sides of each cell: a key of the spacing scale, a number of pixels or a CSS length",
    about: "prop horizontalSpacing",
    fixture: garden({ horizontalSpacing: "xl" }),
    assert: ({ root, all, update }) => {
      const sides = () => [
        ...new Set(
          [...all({ part: "th" }), ...all({ part: "td" })].flatMap((each) => [
            computed(each, "padding-left"),
            computed(each, "padding-right"),
          ]),
        ),
      ];
      expect(sides(), "xl").toEqual(["32px"]);
      update({ horizontalSpacing: 20 });
      expect(sides(), "20").toEqual(["20px"]);
      expect(computed(root, "--table-horizontal-spacing"), "the variable").toBe(pixelsInRem(20));
      update({ horizontalSpacing: "3px" });
      expect(sides(), "3px").toEqual(["3px"]);
    },
    status: "holds",
  },
  {
    id: "Table.horizontal-spacing.variable",
    says: "--table-horizontal-spacing given in a style is the space at both sides of each cell",
    about: "variable --table-horizontal-spacing",
    fixture: garden({ style: { "--table-horizontal-spacing": "5px" } }),
    assert: ({ at }) => {
      expect(computed(at({ part: "td" }), "padding-left"), "a cell").toBe("5px");
    },
    status: "holds",
  },
  {
    id: "Table.vertical-spacing.value",
    says: "verticalSpacing is the space above and below each cell of every section: a key of the spacing scale, a number of pixels or a CSS length",
    about: "prop verticalSpacing",
    fixture: garden({ verticalSpacing: "xl" }),
    assert: ({ root, all, update }) => {
      const ends = () => [
        ...new Set(
          [...all({ part: "th" }), ...all({ part: "td" })].flatMap((each) => [
            computed(each, "padding-top"),
            computed(each, "padding-bottom"),
          ]),
        ),
      ];
      expect(ends(), "xl").toEqual(["32px"]);
      update({ verticalSpacing: 20 });
      expect(ends(), "20").toEqual(["20px"]);
      expect(computed(root, "--table-vertical-spacing"), "the variable").toBe(pixelsInRem(20));
      update({ verticalSpacing: "3px" });
      expect(ends(), "3px").toEqual(["3px"]);
    },
    status: "holds",
  },
  {
    id: "Table.vertical-spacing.variable",
    says: "--table-vertical-spacing given in a style is the space above and below each cell",
    about: "variable --table-vertical-spacing",
    fixture: garden({ style: { "--table-vertical-spacing": "5px" } }),
    assert: ({ at }) => {
      expect(computed(at({ part: "th" }), "padding-top"), "a heading").toBe("5px");
      expect(computed(at({ part: "td" }), "padding-top"), "a cell").toBe("5px");
    },
    status: "holds",
  },
  {
    id: "Table.striped.rows",
    says: "striped fills the odd rows of the body and no row of the header or the footer, even fills the even ones, and each row writes which in data-striped",
    about: "prop striped",
    fixture: garden(),
    assert: (rendered) => {
      const { root, all, update } = rendered;
      const filled = () => [...root.querySelectorAll("tr")].map((each) => backgroundOf(each));
      const pattern = () => filled().map((fill) => fill !== clear);
      const written = () => [...new Set(has(all({ part: "tr" }), "data-striped"))];
      expect([pattern(), written()], "unset").toEqual([
        [false, false, false, false, false],
        [null],
      ]);
      for (const [striped, rows, value] of [
        [true, [false, true, false, true, false], "odd"],
        ["odd", [false, true, false, true, false], "odd"],
        ["even", [false, false, true, false, false], "even"],
        [false, [false, false, false, false, false], null],
      ] as const) {
        update({ striped });
        expect([pattern(), written()], String(striped)).toEqual([rows, [value]]);
      }
    },
    status: "holds",
  },
  {
    id: "Table.striped.color",
    says: "stripedColor fills the striped rows, and sets nothing without striped",
    about: "prop stripedColor",
    fixture: garden({ striped: true, stripedColor: salmon }),
    assert: (rendered) => {
      expect(fills(rendered), "striped").toEqual([salmon, clear, salmon]);
      rendered.update({ striped: false });
      expect(fills(rendered), "not striped").toEqual([clear, clear, clear]);
      expect(computed(rendered.root, "--table-striped-color"), "the variable").not.toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Table.striped.variable",
    says: "--table-striped-color given in a style fills the striped rows",
    about: "variable --table-striped-color",
    fixture: garden({ striped: true, style: { "--table-striped-color": salmon } }),
    assert: (rendered) => {
      expect(fills(rendered), "the rows").toEqual([salmon, clear, salmon]);
    },
    status: "holds",
  },
  {
    id: "Table.highlight-on-hover.toggle",
    says: "highlightOnHover writes data-hover on the rows and fills none of them with no pointer on them",
    about: "prop highlightOnHover",
    fixture: garden({ highlightOnHover: true, highlightOnHoverColor: salmon }),
    assert: (rendered) => {
      const { all, update } = rendered;
      const written = () => new Set(has(all({ part: "tr" }), "data-hover"));
      expect(written(), "highlightOnHover").toEqual(new Set([""]));
      expect(fills(rendered), "the rows").toEqual([clear, clear, clear]);
      update({ highlightOnHover: false });
      expect(written(), "highlightOnHover={false}").toEqual(new Set([null]));
    },
    status: "holds",
  },
  {
    id: "Table.highlight-on-hover.color",
    says: "highlightOnHoverColor sets --table-highlight-on-hover-color, and nothing without highlightOnHover",
    about: "prop highlightOnHoverColor",
    fixture: garden({ highlightOnHoverColor: salmon }),
    assert: ({ root, update }) => {
      const given = () => computed(root, "--table-highlight-on-hover-color");
      expect(given(), "without highlightOnHover").toBe("");
      update({ highlightOnHover: true });
      expect(given(), "with it").toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Table.highlight-on-hover.variable",
    says: "--table-highlight-on-hover-color given in a style reaches the rows",
    about: "variable --table-highlight-on-hover-color",
    fixture: garden({ style: { "--table-highlight-on-hover-color": salmon } }),
    assert: ({ at }) => {
      expect(computed(at({ part: "tr" }), "--table-highlight-on-hover-color"), "a row").toBe(
        salmon,
      );
    },
    status: "holds",
  },
  {
    id: "Table.rows.own-background",
    says: "a bg given to a row shows, over the fill of striped",
    about: "part tr",
    fixture: table({ striped: true }, [body(row([cell("Basil")], { bg: salmon }))]),
    assert: (rendered) => {
      expect(fills(rendered), "the row").toEqual([salmon]);
    },
    status: "holds",
  },
  {
    id: "Table.data.parts",
    says: "data renders its caption, its head and foot as column headings and its body as rows of cells",
    about: "prop data",
    fixture: table({
      data: {
        caption: "What grows",
        head: ["Crop", "Days"],
        body: [
          ["Basil", 60],
          ["Mint", 0],
        ],
        foot: ["Crops", 2],
      },
    }),
    assert: ({ root }) => {
      const texts = (section: string) =>
        [...root.querySelectorAll(`${section} > tr`)].map((each) =>
          cellsOf(each).map((one) => [one.localName, one.getAttribute("scope"), one.textContent]),
        );
      expect(
        [...root.children].map(({ localName }) => localName),
        "the sections",
      ).toEqual(["caption", "thead", "tbody", "tfoot"]);
      expect(root.querySelector("caption")?.textContent, "the caption").toBe("What grows");
      expect(texts("thead"), "the head").toEqual([
        [
          ["th", "col", "Crop"],
          ["th", "col", "Days"],
        ],
      ]);
      expect(texts("tbody"), "the body").toEqual([
        [
          ["td", null, "Basil"],
          ["td", null, "60"],
        ],
        [
          ["td", null, "Mint"],
          ["td", null, "0"],
        ],
      ]);
      expect(texts("tfoot"), "the foot").toEqual([
        [
          ["th", "col", "Crops"],
          ["th", "col", "2"],
        ],
      ]);
    },
    status: "holds",
  },
  {
    id: "Table.data.partial",
    says: "a part data leaves out is not rendered, and new data changes the cells without replacing the rows that stay",
    about: "prop data",
    fixture: table({ data: { body: [["Basil"], ["Mint"]] } }),
    assert: (rendered) => {
      const { root, update } = rendered;
      expect([...root.children].map(({ localName }) => localName)).toEqual(["tbody"]);
      const before = rowsOf(rendered);
      update({ data: { head: ["Crop"], body: [["Basil"], ["Thyme"], ["Rue"]] } });
      const after = rowsOf(rendered);
      expect(
        after.map(({ textContent }) => textContent),
        "the texts",
      ).toEqual(["Basil", "Thyme", "Rue"]);
      expect(after.slice(0, 2), "the rows").toEqual(before);
      expect(root.querySelector("thead")?.textContent, "the head").toBe("Crop");
    },
    status: "holds",
  },
  {
    id: "Table.data.under-children",
    says: "data is not rendered beside children",
    about: "prop data",
    fixture: table({ data: { body: [["Basil"]] } }, [body(row([cell("Mint")]))]),
    assert: ({ root }) => {
      expect(root.textContent, "the table").toBe("Mint");
    },
    status: "holds",
  },
  {
    id: "Table.data.renderer",
    says: "Table.DataRenderer renders data as the parts of the table it is in",
    about: "export Table.DataRenderer",
    fixture: table({ withColumnBorders: true }, [
      unbuilt("TableDataRenderer", { data: { body: [["Basil", "60"]] } }),
    ]),
    assert: ({ root }) => {
      expect(cellsOf(root).map(({ textContent }) => textContent)).toEqual(["Basil", "60"]);
      expect(new Set(has(cellsOf(root), "data-with-column-border"))).toEqual(new Set([""]));
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.stays",
    says: "stickyHeader keeps the header at the top of the area that scrolls, stickyHeaderOffset below it, and writes data-sticky on it",
    about: "prop stickyHeader",
    fixture: unbuilt("Box", { h: 80, style: { overflow: "auto" } }, [
      table({}, [head(row([heading("Crop")])), body(...cropRows, ...cropRows)]),
    ]),
    assert: ({ root, update }) => {
      const thead = root.querySelector("thead") as HTMLElement;
      const from = () =>
        Math.round(thead.getBoundingClientRect().top - root.getBoundingClientRect().top);
      root.scrollTop = 100;
      expect([from(), thead.hasAttribute("data-sticky")], "unset").toEqual([-100, false]);
      update({ stickyHeader: true }, 1);
      expect([from(), thead.hasAttribute("data-sticky")], "stickyHeader").toEqual([0, true]);
      const heads = cellsOf(thead)[0] as HTMLElement;
      const { left, top } = heads.getBoundingClientRect();
      expect(document.elementFromPoint(left + 20, top + 10), "what is on top").toBe(heads);
      update({ stickyHeaderOffset: 16 }, 1);
      expect(from(), "stickyHeaderOffset").toBe(16);
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.fill",
    says: "no cell of a header that stays shows the rows under it, a TableTd in it neither, in both looks",
    about: "prop stickyHeader",
    fixture: table({ stickyHeader: true }, [
      head(row([cell(""), heading("Crop"), cell("Days")])),
      body(...cropRows),
    ]),
    assert: ({ root, at, update }) => {
      const seenThrough = () => {
        const thead = at({ part: "thead" });
        const filled = backgroundOf(thead) !== clear;
        return cellsOf(thead).map((each) => !filled && backgroundOf(each) === clear);
      };
      expect(root.querySelectorAll("thead td"), "the cells that are no heading").toHaveLength(2);
      expect(seenThrough(), "default").toEqual([false, false, false]);
      update({ variant: "transparent" });
      expect(seenThrough(), "transparent").toEqual([false, false, false]);
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.corners",
    says: "the corners of a header that stays show no row under it once the rows scroll, and keep inside the round corners of the tray before that",
    about: "prop stickyHeader",
    fixture: unbuilt("Box", { h: 80, w: 300, style: { overflow: "auto" } }, [
      table({ stickyHeader: true }, [head(row([heading("Crop")])), body(...cropRows, ...cropRows)]),
    ]),
    assert: ({ root }) => {
      const thead = root.querySelector("thead") as HTMLElement;
      const atTheCorner = () => {
        const { left, top } = thead.getBoundingClientRect();
        return document.elementFromPoint(left + 1, top + 1);
      };
      expect(atTheCorner(), "before").toBe(root);
      root.scrollTop = 60;
      expect(thead.contains(atTheCorner()), "scrolled").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.caption",
    says: "a caption over a header that stays keeps its corners",
    about: "prop captionSide",
    fixture: garden({ stickyHeader: true, captionSide: "top" }),
    assert: ({ at }) => {
      const caption = at({ part: "caption" });
      const { left, right, top } = caption.getBoundingClientRect();
      const corners = [left + 1, right - 1].map((x) => document.elementFromPoint(x, top + 1));
      expect(corners, "at the start and at the end").toEqual([caption, caption]);
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.offset",
    says: "stickyHeaderOffset is a number of pixels, written in rem, or a CSS length, and sets nothing without stickyHeader",
    about: "prop stickyHeaderOffset",
    fixture: garden({ stickyHeaderOffset: 60 }),
    assert: ({ root, at, update }) => {
      const given = () => computed(root, "--table-sticky-header-offset");
      expect(given(), "without stickyHeader").toBe("0px");
      update({ stickyHeader: true });
      expect(given(), "60").toBe(pixelsInRem(60));
      expect(computed(at({ part: "thead" }), "top"), "the header's top").toBe("60px");
      update({ stickyHeaderOffset: "10px" });
      expect(computed(at({ part: "thead" }), "top"), "10px").toBe("10px");
    },
    status: "holds",
  },
  {
    id: "Table.sticky-header.variable",
    says: "--table-sticky-header-offset given in a style is where the header stays",
    about: "variable --table-sticky-header-offset",
    fixture: garden({ stickyHeader: true, style: { "--table-sticky-header-offset": "7px" } }),
    assert: ({ at }) => {
      expect(computed(at({ part: "thead" }), "top"), "the header's top").toBe("7px");
    },
    status: "holds",
  },
  {
    id: "Table.tabular-nums.toggle",
    says: "tabularNums gives the digits one width and writes data-tabular-nums",
    about: "prop tabularNums",
    fixture: garden(),
    assert: ({ root, at, update }) => {
      const read = () => [
        computed(at({ part: "td" }), "font-variant-numeric"),
        root.hasAttribute("data-tabular-nums"),
      ];
      expect(read(), "unset").toEqual(["normal", false]);
      update({ tabularNums: true });
      expect(read(), "tabularNums").toEqual(["tabular-nums", true]);
    },
    status: "holds",
  },
  {
    id: "Table.variant.vertical",
    says: "variant vertical fills the headings of the body and writes data-variant",
    about: "prop variant",
    fixture: table({}, [body(row([heading("Crop"), cell("Basil")]))]),
    assert: ({ root, at, update }) => {
      expect(backgroundOf(at({ part: "th" })), "unset").toBe(clear);
      update({ variant: "vertical" });
      expect(root.dataset.variant, "data-variant").toBe("vertical");
      expect(backgroundOf(at({ part: "th" })), "a heading").not.toBe(clear);
      expect(backgroundOf(at({ part: "td" })), "a cell").toBe(clear);
    },
    status: "holds",
  },
  {
    id: "Table.variant.transparent",
    says: "the table is a filled tray with its body as a card of another colour, and variant transparent has neither, takes the colour of the text around it, and fills the header",
    about: "prop variant",
    fixture: garden(),
    assert: ({ root, at, update }) => {
      const read = () =>
        [root, at({ part: "tbody" }), at({ part: "th" })].map((each) => backgroundOf(each));
      const [tray, card, header] = read();
      expect(header, "the header").toBe(clear);
      expect(new Set([tray, card, clear]).size, "the tray and the card").toBe(3);
      update({ variant: "transparent" });
      expect(root.dataset.variant, "data-variant").toBe("transparent");
      expect(read(), "transparent").toEqual([clear, clear, tray]);
      expect(textOf(root), "its text").toBe(textOf(root.parentElement as HTMLElement));
    },
    status: "holds",
  },
  {
    id: "Table.headings.text",
    says: "a heading starts where the cells under it start",
    about: "part th",
    fixture: garden(),
    assert: ({ at }) => {
      expect(computed(at({ part: "th" }), "text-align"), "text-align").toBe("start");
      expect(at({ part: "th" }).getBoundingClientRect().left, "its left").toBe(
        at({ part: "td" }).getBoundingClientRect().left,
      );
    },
    status: "holds",
  },
  {
    id: "Table.header.corners",
    says: "with variant transparent the header is one rounded bar: a header of one row has four round corners, and one of two rows its two at the top, on a heading or a cell",
    about: "part thead",
    fixture: table({ variant: "transparent" }, [
      head(row([heading("Crop"), cell("Days")]), row([heading("Name"), cell("Number")])),
      body(...cropRows),
    ]),
    assert: ({ at }) => {
      const corners = cellsOf(at({ part: "thead" })).map((each) =>
        ["top-left", "top-right", "bottom-right", "bottom-left"].map(
          (corner) => computed(each, `border-${corner}-radius`) !== "0px",
        ),
      );
      expect(corners, "Crop, Days, Name, Number").toEqual([
        [true, false, false, false],
        [false, true, false, false],
        [false, false, false, false],
        [false, false, false, false],
      ]);
    },
    status: "holds",
  },
  {
    id: "Table.nested.own-settings",
    says: "a table in a cell or in the header of another takes none of its settings, but tabularNums, which its text inherits",
    about: "every part",
    fixture: table(
      {
        borderColor: salmon,
        horizontalSpacing: 40,
        verticalSpacing: 40,
        layout: "fixed",
        striped: true,
        stripedColor: salmon,
        withColumnBorders: true,
        variant: "vertical",
        stickyHeader: true,
        stickyHeaderOffset: 30,
      },
      [body(row([unbuilt("TableTd", {}, [small("inner")])]))],
    ),
    assert: ({ root, beside }) => {
      const inner = root.querySelector<HTMLElement>('[data-testid="inner"]') as HTMLElement;
      const read = (each: HTMLElement) => {
        const looks = (selector: string, names: readonly string[]) =>
          names.map((name) =>
            computed(each.querySelector<HTMLElement>(`:scope > ${selector}`) as HTMLElement, name),
          );
        return [
          computed(each, "table-layout"),
          looks("thead", ["top"]),
          looks("thead th", ["padding-top", "padding-left", "background-color", "color"]),
          looks("tbody th", ["padding-top", "background-color", "color", "font-size"]),
          looks("tbody tr", ["background-color"]),
          looks("tbody tr:last-child td", ["border-top-color", "border-top-width"]),
        ];
      };
      const other = beside(small("alone"));
      const outside = document.querySelector<HTMLElement>('[data-testid="alone"]') as HTMLElement;
      const expected = read(outside);
      other.unmount();
      expect(read(inner), "the inner table").toEqual(expected);
    },
    status: "holds",
  },
  {
    id: "Table.nested.in-a-header",
    says: "a table in the header or in a later row of a transparent one has its own corners, lines and fills",
    about: "every part",
    fixture: table({ variant: "transparent" }, [
      head(row([unbuilt("TableTh", {}, [unlined("in-the-header")])])),
      body(...cropRows, row([unbuilt("TableTd", {}, [unlined("in-a-row")])])),
    ]),
    assert: ({ root, beside }) => {
      const read = (each: Element | null) =>
        cellsOf(each as Element).map((one) =>
          ["border-start-start-radius", "border-top-width", "background-color"].map((name) =>
            computed(one, name),
          ),
        );
      const other = beside(unlined("alone"));
      const expected = read(document.querySelector('[data-testid="alone"]'));
      other.unmount();
      for (const where of ["in-the-header", "in-a-row"]) {
        expect(read(root.querySelector(`[data-testid="${where}"]`)), where).toEqual(expected);
      }
    },
    status: "holds",
  },
  {
    id: "Table.part-styling.from-the-table",
    says: "classes, styles, vars and attributes given to the Table for its parts reach each of them, under the part's own",
    about: "every part",
    fixture: table(
      {
        classes: { td: "from-the-table" },
        styles: { td: { color: olive, "outline-color": olive } },
        vars: () => ({ td: { "--spec-given": "3px" } }),
        attributes: { td: { "data-given": "table", title: "Hint" } },
      },
      [body(row([cell("Basil"), cell("60", { styles: { root: { color: salmon } } })]))],
    ),
    assert: ({ all }) => {
      expect(
        all({ part: "td" }).map((each) => [
          each.classList.contains("from-the-table"),
          textOf(each),
          computed(each, "outline-color"),
          computed(each, "--spec-given"),
          each.getAttribute("data-given"),
          each.title,
        ]),
        "what each cell carries",
      ).toEqual([
        [true, olive, olive, "3px", "table", "Hint"],
        [true, salmon, olive, "3px", "table", "Hint"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Table.unstyled.parts",
    says: "unstyled given to the Table drops the look of its parts too",
    about: "every part",
    fixture: garden({ unstyled: true }),
    assert: ({ root, at }) => {
      expect(computed(root, "border-collapse"), "the table").toBe("separate");
      expect(computed(root, "border-spacing"), "its spacing").not.toBe("0px");
      expect(computed(at({ part: "td" }), "padding-left"), "a cell").toBe("1px");
      expect(computed(at({ part: "th" }), "background-color"), "a heading").toBe(clear);
    },
    status: "holds",
  },
  ...reference.exports.map((name): TableEntry => {
    const member = name.slice("Table.".length);
    return {
      id: `Table.statics.${member.toLowerCase()}`,
      says: `${name} is the Table${member} the library exports`,
      about: `export ${name}`,
      fixture: garden(),
      assert: ({ exports }) => {
        const carried: unknown = Reflect.get(Object(exports["Table"]), member);
        expect(carried, name).toBeTypeOf("function");
        expect(carried, name).toBe(exports[`Table${member}`]);
      },
      status: "holds",
    };
  }),
];

export const tableSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...tableMembers(reference)],
};
