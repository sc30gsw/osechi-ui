import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["lineClamp", "order", "size", "textWrap"],
  parts: ["root"],
  variables: ["--title-fw", "--title-lh", "--title-fz", "--title-line-clamp", "--title-text-wrap"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "A heading";

const long = "A heading that is far too long for a narrow box ".repeat(4);

const { salmon } = testColours;

const headings = [
  { order: 1, size: 36, line: 40 },
  { order: 2, size: 30, line: 36 },
  { order: 3, size: 24, line: 32 },
  { order: 4, size: 20, line: 28 },
  { order: 5, size: 18, line: 28 },
  { order: 6, size: 16, line: 24 },
] as const;

const scale = { xs: 12, sm: 14, md: 16, lg: 18, xl: 20 } as const;

const wraps = ["wrap", "nowrap", "balance", "pretty", "stable"] as const;

const title = (props: PropsOf<"Title"> = {}, children = content) =>
  fixture("Title", props, children);

const themed = (
  theme: NonNullable<PropsOf<"OsechiProvider">["theme"]>,
  props: PropsOf<"Title"> = {},
): Fixture => ({ ...title(props), provider: { props: { theme } } });

const pixels = (root: HTMLElement, property: string) => Number.parseFloat(computed(root, property));

const expectType = (
  root: HTMLElement,
  type: { readonly size: number; readonly line: number; readonly weight?: number },
  what: string,
) => {
  expect(pixels(root, "font-size"), `${what}: font size`).toBeCloseTo(type.size, 2);
  expect(pixels(root, "line-height"), `${what}: line height`).toBeCloseTo(type.line, 2);
  expect(pixels(root, "font-weight"), `${what}: weight`).toBe(type.weight ?? 600);
};

function innerTitle(root: HTMLElement): HTMLElement {
  const inner = root.querySelector<HTMLElement>("h1, h2, h3, h4, h5, h6");
  if (inner === null) throw new Error("the fixture renders no Title");
  return inner;
}

const themedHeading = { fontSize: "50px", lineHeight: "1.5", fontWeight: "300" } as const;

export const titleSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Title",
      reference,
      fixture: (props) => unbuilt("Title", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Title", (props) => unbuilt("Title", props, content)),
    {
      id: "Title.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: title(),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Title.order.default",
      says: 'with no props the root is an h1 with data-order="1", no data-line-clamp, the type of h1 and no margin',
      about: "prop order",
      fixture: title(),
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("h1");
        expect(root.getAttribute("data-order"), "data-order").toBe("1");
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp").toBe(false);
        expectType(root, headings[0], "h1");
        expect(computed(root, "margin-top"), "margin-top").toBe("0px");
        expect(computed(root, "margin-bottom"), "margin-bottom").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Title.order.levels",
      says: "order given 1 to 6 renders that heading element with its number in data-order, and its font size, line height and weight",
      about: "variable --title-fw",
      fixture: fixture(
        "Box",
        {},
        headings.map(({ order }) => title({ order })),
      ),
      assert: ({ root }) => {
        const rendered = [...root.children].filter((child) => child instanceof HTMLElement);
        expect(
          rendered.map((element) => [element.localName, element.getAttribute("data-order")]),
          "elements",
        ).toEqual(headings.map(({ order }) => [`h${order}`, String(order)]));
        for (const [index, heading] of headings.entries()) {
          expectType(rendered[index], heading, `h${heading.order}`);
        }
      },
      status: "holds",
    },
    {
      id: "Title.order.outside",
      says: 'an order the type refuses, 0, 7 or "2", renders nothing, and 2 after it renders an h2',
      about: "prop order",
      fixture: unbuilt("Box", {}, [unbuilt("Title", { order: 7 }, content)]),
      assert: ({ root, update }) => {
        for (const order of [7, 0, "2"]) {
          update({ order }, 1);
          expect(root.childElementCount, `order ${JSON.stringify(order)}`).toBe(0);
        }
        update({ order: 2 }, 1);
        expect(innerTitle(root).localName, "order 2").toBe("h2");
      },
      status: "holds",
    },
    {
      id: "Title.size.heading",
      says: "size given h1 to h6 takes the font size, line height and weight of that heading, writes data-size and keeps the element of order",
      about: "variable --title-lh",
      fixture: title(),
      assert: ({ root, update }) => {
        for (const heading of headings) {
          const size = `h${heading.order}`;
          update({ size });
          expectType(root, heading, size);
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
        expect(root.localName, "element").toBe("h1");
      },
      status: "holds",
    },
    {
      id: "Title.size.scale",
      says: "size given xs to xl takes that step of the font-size scale, and keeps the line height, as a factor of the font size, and the weight of order",
      about: "prop size",
      fixture: title({ order: 2 }),
      assert: ({ root, update }) => {
        for (const [size, font] of Object.entries(scale)) {
          update({ size });
          expectType(root, { size: font, line: font * 1.2 }, size);
        }
      },
      status: "holds",
    },
    {
      id: "Title.size.number",
      says: "size given a number, or its digits in a string, sets the font size to that many pixels in rem with no data-size, and the lines stay as far apart, for the size of the letters, as those of order",
      about: "variable --title-fz",
      fixture: title({ order: 3, size: 60 }),
      assert: ({ root, update }) => {
        for (const size of [60, "60"]) {
          update({ size });
          expect(computed(root, "--title-fz"), "--title-fz").toBe(pixelsInRem(60));
          expectType(root, { size: 60, line: 80 }, JSON.stringify(size));
          expect(root.hasAttribute("data-size"), "data-size").toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Title.size.length",
      says: "size given a CSS length sets the font size alone",
      about: "prop size",
      fixture: title({ order: 6, size: "1.25rem" }),
      assert: ({ root }) => {
        expectType(root, { size: 20, line: 30 }, "1.25rem");
      },
      status: "holds",
    },
    {
      id: "Title.variables.type",
      says: "vars given --title-fz, --title-lh and --title-fw sets the root's type",
      about: "variable --title-fz",
      fixture: unbuilt(
        "Title",
        {
          vars: () => ({
            root: { "--title-fz": "11px", "--title-lh": "13px", "--title-fw": "400" },
          }),
        },
        content,
      ),
      assert: ({ root }) => {
        expectType(root, { size: 11, line: 13, weight: 400 }, "vars");
      },
      status: "holds",
    },
    {
      id: "Title.color.parent",
      says: "the heading takes the colour of its parent",
      about: "every part",
      fixture: fixture("Box", { c: salmon }, [title()]),
      assert: ({ root }) => {
        expect(computed(innerTitle(root), "color"), "color").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Title.line-clamp.lines",
      says: "lineClamp cuts the heading after that many lines with an ellipsis, with data-line-clamp, and nothing cuts it when it is taken away",
      about: "prop lineClamp",
      fixture: title({ w: 200, lineClamp: 2 }, long),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp").toBe(true);
        expect(computed(root, "--title-line-clamp"), "--title-line-clamp").toBe("2");
        expect(root.getBoundingClientRect().height, "height of two lines").toBeCloseTo(80, 0);
        expect(computed(root, "text-overflow"), "text-overflow").toBe("ellipsis");
        update({ lineClamp: undefined });
        expect(root.hasAttribute("data-line-clamp"), "data-line-clamp unset").toBe(false);
        expect(computed(root, "--title-line-clamp"), "--title-line-clamp unset").toBe("");
        expect(root.getBoundingClientRect().height, "height unclamped").toBeGreaterThan(100);
      },
      status: "holds",
    },
    {
      id: "Title.line-clamp.variable",
      says: "vars given --title-line-clamp sets the number of lines a clamped Title shows",
      about: "variable --title-line-clamp",
      fixture: unbuilt(
        "Title",
        { w: 200, lineClamp: 2, vars: () => ({ root: { "--title-line-clamp": "1" } }) },
        long,
      ),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().height, "height of one line").toBeCloseTo(40, 0);
      },
      status: "holds",
    },
    {
      id: "Title.text-wrap.value",
      says: "textWrap sets the root's text-wrap for each of its values, the heading wraps without it, and it wraps in an engine that lacks the value",
      about: "prop textWrap",
      fixture: title(),
      assert: ({ root, update }) => {
        expect(computed(root, "text-wrap"), "no textWrap").toBe("wrap");
        for (const textWrap of wraps) {
          update({ textWrap });
          expect(computed(root, "--title-text-wrap"), textWrap).toBe(textWrap);
          expect(computed(root, "text-wrap"), textWrap).toBe(
            CSS.supports("text-wrap", textWrap) ? textWrap : "wrap",
          );
        }
      },
      status: "holds",
    },
    {
      id: "Title.text-wrap.variable",
      says: "vars given --title-text-wrap sets the root's text-wrap",
      about: "variable --title-text-wrap",
      fixture: unbuilt(
        "Title",
        { vars: () => ({ root: { "--title-text-wrap": "balance" } }) },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "text-wrap"), "text-wrap").toBe("balance");
      },
      status: "holds",
    },
    {
      id: "Title.theme.sizes",
      says: "a theme's headings.sizes.h2 gives its font size, line height and weight to order 2 and to size h2, and not to order 1",
      about: "prop size",
      fixture: themed({ headings: { sizes: { h2: themedHeading } } }, { order: 2 }),
      assert: ({ root, beside }) => {
        const own = { size: 50, line: 75, weight: 300 };
        expectType(root, own, "order 2");
        beside({ ...title({ size: "h2", id: "sized" }) });
        beside({ ...title({ id: "first" }) });
        const besideRoot = (id: string) => {
          const found = document.getElementById(id);
          if (found === null) throw new Error(`The page holds no #${id}.`);
          return found;
        };
        expectType(besideRoot("sized"), own, "size h2");
        expectType(besideRoot("first"), headings[0], "order 1");
      },
      status: "holds",
    },
    {
      id: "Title.theme.weight",
      says: "a theme's headings.fontWeight is the weight of each heading but one whose size in the theme has its own",
      about: "variable --title-fw",
      fixture: themed({ headings: { fontWeight: "500", sizes: { h2: { fontWeight: "300" } } } }),
      assert: ({ root, update }) => {
        expect(computed(root, "font-weight"), "h1").toBe("500");
        update({ size: "h2" });
        expect(computed(root, "font-weight"), "h2").toBe("300");
      },
      status: "holds",
    },
    {
      id: "Title.theme.nested",
      says: "inside a provider whose theme gives h1 a weight, one that gives headings.fontWeight and a selector of its own changes the other headings and leaves h1 its weight",
      about: "variable --title-fw",
      fixture: {
        ...fixture("Box", { id: "nested-headings" }, [
          fixture(
            "OsechiProvider",
            {
              cssVariablesSelector: "#nested-headings",
              theme: { headings: { fontWeight: "500" } },
            },
            [title(), title({ order: 2 })],
          ),
        ]),
        provider: { props: { theme: { headings: { sizes: { h1: { fontWeight: "900" } } } } } },
      },
      assert: ({ root }) => {
        const weights = [...root.querySelectorAll("h1, h2")].map((heading) =>
          computed(heading, "font-weight"),
        );
        expect(weights, "h1, h2").toEqual(["900", "500"]);
      },
      status: "holds",
    },
    {
      id: "Title.theme.text-wrap",
      says: "a theme's headings.textWrap is the text-wrap of a Title given no textWrap",
      about: "prop textWrap",
      fixture: themed({ headings: { textWrap: "balance" } }),
      assert: ({ root, update }) => {
        expect(computed(root, "text-wrap"), "the theme's").toBe("balance");
        update({ textWrap: "nowrap" });
        expect(computed(root, "text-wrap"), "the Title's").toBe("nowrap");
      },
      status: "holds",
    },
    {
      id: "Title.theme.font-family",
      says: "a theme's headings.fontFamily is the font of a Title, over its parent's",
      about: "every part",
      fixture: {
        ...fixture("Box", { ff: "Courier" }, [title()]),
        provider: { props: { theme: { headings: { fontFamily: "Georgia" } } } },
      },
      assert: ({ root }) => {
        expect(computed(innerTitle(root), "font-family"), "font-family").toBe("Georgia");
      },
      status: "holds",
    },
    {
      id: "Title.theme.font-family-of-the-page",
      says: "a theme's fontFamily is the font of a Title when the theme gives no headings.fontFamily",
      about: "every part",
      fixture: themed({ fontFamily: "Georgia" }),
      assert: ({ root }) => {
        expect(computed(root, "font-family"), "font-family").toBe("Georgia");
      },
      status: "holds",
    },
    {
      id: "Title.layout.border-box",
      says: "the padding of the root counts inside the width it is given",
      about: "every part",
      fixture: title({ w: 200, p: 12 }),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Title.layout.unstyled",
      says: "unstyled gives a plain heading in the font of its parent, and keeps its stable class and data attributes",
      about: "every part",
      fixture: unbuilt("Box", { fz: 10, ff: "Georgia" }, [
        unbuilt("Title", { unstyled: true, order: 2, lineClamp: 1 }, content),
      ]),
      assert: ({ root }) => {
        const inner = innerTitle(root);
        expect(computed(inner, "font-size"), "the browser's 1.5em").toBe("15px");
        expect(computed(inner, "font-family"), "font-family").toBe("Georgia");
        expect(computed(inner, "display"), "display").toBe("block");
        expect(inner.classList.contains("osechi-Title-root"), "the part's class").toBe(true);
        expect(inner.getAttribute("data-order"), "data-order").toBe("2");
        expect(inner.hasAttribute("data-line-clamp"), "data-line-clamp").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Title.style.over-own",
      says: "style given a font size, weight or line height wins over the root's own",
      about: "every part",
      fixture: title({
        size: "xl",
        style: { "font-size": "11px", "font-weight": "400", "line-height": "13px" },
      }),
      assert: ({ root }) => {
        expectType(root, { size: 11, line: 13, weight: 400 }, "style");
      },
      status: "holds",
    },
  ],
};
