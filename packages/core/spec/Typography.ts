import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const article = `
  <h1>Tea</h1>
  <h2>How to brew it</h2>
  <p>Use <a href="#fresh">fresh water</a>, <strong>just</strong> boiled.</p>
  <p>You need:</p>
  <ul><li>a pot</li><li>leaves<ul><li>green</li></ul></li></ul>
  <ul data-type="taskList"><li>boil</li></ul>
  <blockquote>A cup is a pause.<cite>A guest</cite></blockquote>
  <pre><code>brew(3)</code></pre>
  <p>Press <kbd>Enter</kbd>, run <code>brew</code> and <mark>wait</mark>.</p>
  <hr>
  <table>
    <caption>Times</caption>
    <thead><tr><th>Tea</th><th>Minutes</th></tr></thead>
    <tbody><tr><td>Green</td><td>2</td></tr><tr><td>Black</td><td>4</td></tr></tbody>
  </table>
  <details><summary>More</summary><p>Rinse the pot.</p></details>
`;

const written = (html: string) => unbuilt("Typography", { innerHTML: html });

const reader =
  ({ root }: Pick<Rendered, "root">) =>
  (selector: string, property: string, at = 0) => {
    const found = root.querySelectorAll(selector)[at];
    if (found === undefined) throw new Error(`the content has no ${selector}`);
    return getComputedStyle(found).getPropertyValue(property);
  };

const entries: readonly Entry[] = [
  {
    id: "Typography.content.headings",
    says: "a heading in it takes the size, the weight and the space of its level, and a heading right after another takes no space above",
    about: "every part",
    fixture: written(`<p>Start</p><h2>Two</h2><h3>Three</h3><p>Text</p><h3>Three</h3><p>End</p>`),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("h2", "font-size"), "the size of h2").toBe("30px");
      expect(read("h2", "font-weight"), "the weight of h2").toBe("600");
      expect(read("h2", "margin-top"), "above h2").toBe("48px");
      expect(read("h3", "margin-top"), "above h3 right after h2").toBe("0px");
      expect(read("h3", "margin-top", 1), "above h3 after a text").toBe("40px");
    },
    status: "holds",
  },
  {
    id: "Typography.content.edges",
    says: "the first and the last element in it take no space outside",
    about: "every part",
    fixture: written("<h1>First</h1><p>Middle</p><p>Last</p>"),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("h1", "margin-top"), "above the first").toBe("0px");
      expect(read("p", "margin-bottom"), "below the middle").toBe("20px");
      expect(read("p", "margin-bottom", 1), "below the last").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "Typography.content.list-last",
    says: "a list that ends it takes no space below, and a list in an item keeps its space above",
    about: "every part",
    fixture: written("<p>Need:</p><ul><li>a<ul><li>b</li></ul></li></ul>"),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("ul", "margin-bottom"), "below the list").toBe("0px");
      expect(read("li > ul", "margin-top"), "above the inner list").toBe("8px");
    },
    status: "holds",
  },
  {
    id: "Typography.content.cite",
    says: "a cite in a quote stands on a line of its own, and one in a sentence stays in it",
    about: "every part",
    fixture: written(
      "<p>I read <cite>Dune</cite>.</p><blockquote>Fear.<cite>Dune</cite></blockquote>",
    ),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("p > cite", "display"), "in a sentence").toBe("inline");
      expect(read("blockquote > cite", "display"), "in a quote").toBe("block");
    },
    status: "holds",
  },
  {
    id: "Typography.content.details",
    says: "the triangle of an open details points down in both directions of reading",
    about: "every part",
    fixture: written(
      '<details open><summary>A</summary></details><details open dir="rtl"><summary>B</summary></details>',
    ),
    assert: ({ root }) => {
      const borders = [...root.querySelectorAll("summary")].map((each) => {
        const { borderBottomWidth, borderLeftColor, borderRightColor, borderTopWidth } =
          getComputedStyle(each, "::before");
        return [borderTopWidth, borderBottomWidth, borderLeftColor, borderRightColor];
      });
      const down = ["6px", "0px", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"];
      expect(borders).toEqual([down, down]);
    },
    status: "holds",
  },
  {
    id: "Typography.content.lists",
    says: "a list is indented with a space between its items, an inner list stands nearer, and a task list is left as it is",
    about: "every part",
    fixture: written(article),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("ul", "padding-inline-start"), "the indent").toBe("24px");
      expect(read("ul > li", "margin-top", 1), "between two items").toBe("8px");
      expect(read("li > ul", "margin-bottom"), "below the inner list").toBe("0px");
      expect(read("ul", "margin-bottom"), "below the list").toBe("20px");
      expect(read("ul[data-type]", "padding-inline-start"), "the task list").toBe("40px");
    },
    status: "holds",
  },
  {
    id: "Typography.content.code",
    says: "code has a fill of its own, and none inside pre, which has one and scrolls",
    about: "every part",
    fixture: written(article),
    assert: (rendered) => {
      const read = reader(rendered);
      const none = "rgba(0, 0, 0, 0)";
      expect(read("p > code", "background-color"), "in a text").not.toBe(none);
      expect(read("pre", "background-color"), "pre").toBe(read("p > code", "background-color"));
      expect(read("pre > code", "background-color"), "in pre").toBe(none);
      expect(read("pre", "overflow-x"), "a long line").toBe("auto");
    },
    status: "holds",
  },
  {
    id: "Typography.content.table",
    says: "a table takes the whole width, with a line under each row but the last",
    about: "every part",
    fixture: written(article),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("table", "width"), "the width").toBe(computed(rendered.root, "width"));
      expect(read("td", "border-bottom-width"), "the first row").toBe("1px");
      expect(read("tr:last-of-type > td", "border-bottom-width"), "the last row").toBe("0px");
      expect(read("caption", "caption-side"), "the caption").toBe("bottom");
    },
    status: "holds",
  },
  {
    id: "Typography.content.accessible",
    says: "a whole article in it has no accessibility problem",
    about: "every part",
    fixture: written(article),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Typography.content.components",
    says: "a component of the library in it keeps its own look",
    about: "every part",
    fixture: unbuilt("Typography", {}, [
      unbuilt("Text", {}, "Before"),
      unbuilt("Title", { order: 2 }, "Title"),
      unbuilt("Code", { block: true }, "code"),
      unbuilt("Image", { src: "data:,", alt: "", h: 100, w: 200 }),
      unbuilt("Table", {}, [
        unbuilt("Table.Tbody", {}, [
          unbuilt("Table.Tr", {}, [unbuilt("Table.Td", {}, "Green")]),
          unbuilt("Table.Tr", {}, [unbuilt("Table.Td", {}, "Black")]),
        ]),
      ]),
      unbuilt("Text", {}, "After"),
    ]),
    assert: (rendered) => {
      const read = reader(rendered);
      expect(read("h2", "margin-top"), "a Title").toBe("0px");
      expect(read("p", "margin-bottom"), "a Text").toBe("0px");
      expect(read("pre", "margin-top"), "a Code").toBe("0px");
      expect(read("img", "margin-bottom"), "an Image").toBe("0px");
      expect(read("table", "margin-bottom"), "a Table").toBe("0px");
      expect(read("td", "border-bottom-width"), "a cell").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "Typography.content.unstyled",
    says: "with unstyled its content looks as the browser draws it",
    about: "every part",
    fixture: unbuilt("Typography", { innerHTML: "<p>A</p><p>B</p>", unstyled: true }),
    assert: (rendered) => {
      expect(reader(rendered)("p", "margin-top"), "above the first").toBe("16px");
    },
    status: "holds",
  },
];

export const typographySpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Typography",
      reference,
      fixture: (props) => unbuilt("Typography", props, "Content"),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...entries,
  ],
};
