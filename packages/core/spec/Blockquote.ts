import { expect } from "vite-plus/test";
import { computed, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["icon", "iconSize", "color", "cite", "textWrap"],
  parts: ["root", "icon", "cite"],
  variables: ["--bq-bd", "--bq-icon-color", "--bq-icon-size", "--bq-text-wrap"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "Quote";

const { salmon, olive } = testColours;

const quote = (props: Props = {}) => unbuilt("Blockquote", props, content);
const full = (props: Props = {}) => quote({ icon: "i", cite: "Source", ...props });

const iconPart = { part: "icon" } as const;
const citePart = { part: "cite" } as const;

const lineOf = (root: HTMLElement) => computed(root, "border-inline-start-color");
const inkOf = (element: Element) => computed(element, "color");

export const blockquoteSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Blockquote",
      reference,
      fixture: full,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Blockquote", full),
    {
      id: "Blockquote.layout.order",
      says: "the root is a blockquote that holds the icon, the quote and the source from top to bottom",
      about: "every part",
      fixture: full(),
      assert: ({ root, at }) => {
        expect(root.localName, "root").toBe("blockquote");
        expect(root.textContent, "in order").toBe("iQuoteSource");
        const icon = at(iconPart);
        const cite = at(citePart);
        expect(icon.localName, "icon").toBe("span");
        expect(cite.localName, "cite").toBe("cite");
        expect(
          cite.getBoundingClientRect().top - icon.getBoundingClientRect().bottom,
          "a line of the quote lies between them",
        ).toBeGreaterThanOrEqual(28);
      },
      status: "holds",
    },
    {
      id: "Blockquote.layout.gaps",
      says: "8px lie between the quote and each of the icon and the source, the source is upright, and the root has no margin of its own",
      about: "every part",
      fixture: full(),
      assert: ({ root, at }) => {
        expect(computed(root, "margin"), "root").toBe("0px");
        expect(computed(at(iconPart), "margin-bottom"), "under the icon").toBe("8px");
        expect(computed(at(citePart), "margin-top"), "over the source").toBe("8px");
        expect(computed(at(citePart), "font-style"), "source").toBe("normal");
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon.hidden-from-assistive-technology",
      says: "the icon is a decoration, hidden from assistive technology",
      about: "prop icon",
      fixture: full(),
      assert: ({ at }) => {
        expect(at(iconPart).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon.empty",
      says: "an icon that holds nothing to show renders no part, and one given later renders it",
      about: "prop icon",
      fixture: quote(),
      assert: ({ all, update }) => {
        for (const icon of [undefined, null, false, ""]) {
          update({ icon });
          expect(all(iconPart), JSON.stringify(icon)).toHaveLength(0);
        }
        update({ icon: "i" });
        expect(all(iconPart), "given later").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Blockquote.cite.empty",
      says: "a cite that holds nothing to show renders no part, and one given later renders it",
      about: "prop cite",
      fixture: quote(),
      assert: ({ root, all, update }) => {
        for (const cite of [undefined, null, false, ""]) {
          update({ cite });
          expect(all(citePart), JSON.stringify(cite)).toHaveLength(0);
        }
        update({ cite: "Source" });
        expect(all(citePart), "given later").toHaveLength(1);
        expect(root.hasAttribute("cite"), "the element's own attribute").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-size.box",
      says: "iconSize gives the icon's width, height and font size, 24 unless given or empty",
      about: "prop iconSize",
      fixture: full(),
      assert: ({ at, update }) => {
        const sizes = () =>
          ["width", "height", "font-size"].map((property) => computed(at(iconPart), property));
        expect(sizes(), "no iconSize").toEqual(["24px", "24px", "24px"]);
        update({ iconSize: 40 });
        expect(sizes(), "40").toEqual(["40px", "40px", "40px"]);
        update({ iconSize: "2rem" });
        expect(sizes(), "2rem").toEqual(["32px", "32px", "32px"]);
        update({ iconSize: "" });
        expect(sizes(), "an empty size").toEqual(["24px", "24px", "24px"]);
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.palette",
      says: "a palette gives the line its shade 6 and the icon its shade 9, a shade gives both that shade, and no color is the primary palette",
      about: "prop color",
      fixture: full(),
      assert: ({ root, at, update }) => {
        const painted = () => [lineOf(root), inkOf(at(iconPart))];
        const none = painted();
        for (const palette of ["primary", "red"]) {
          update({ color: palette });
          const [line, icon] = painted();
          update({ color: `${palette}.6` });
          expect(painted(), `${palette}.6`).toEqual([line, line]);
          update({ color: `${palette}.9` });
          expect(painted(), `${palette}.9`).toEqual([icon, icon]);
          expect(icon, `${palette} has two shades`).not.toBe(line);
          if (palette === "primary") expect(none, "no color").toEqual([line, icon]);
          else expect(none, "another palette").not.toEqual([line, icon]);
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.primary-shade",
      says: "without a color the line takes the theme's primaryShade",
      about: "variable --bq-bd",
      fixture: { ...full(), provider: { props: { theme: { primaryShade: 3 } } } },
      assert: ({ root, update }) => {
        const line = lineOf(root);
        update({ color: "primary.3" });
        expect(lineOf(root), "shade 3").toBe(line);
        update({ color: "primary.6" });
        expect(lineOf(root), "shade 6").not.toBe(line);
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.invalid",
      says: "a color that is empty or names no colour paints the line and the icon as no color does",
      about: "prop color",
      fixture: full(),
      assert: ({ root, at, update }) => {
        const none = [lineOf(root), inkOf(at(iconPart))];
        for (const color of ["", "nope", "red.12"]) {
          update({ color });
          expect([lineOf(root), inkOf(at(iconPart))], JSON.stringify(color)).toEqual(none);
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.css",
      says: "a CSS colour paints the line and the icon and leaves the quote and the source as they are",
      about: "prop color",
      fixture: full({ color: salmon }),
      assert: ({ root, at, update }) => {
        expect(lineOf(root), "line").toBe(salmon);
        expect(inkOf(at(iconPart)), "icon").toBe(salmon);
        const text = [inkOf(root), inkOf(at(citePart))];
        update({ color: olive });
        expect(lineOf(root), "the next line").toBe(olive);
        expect([inkOf(root), inkOf(at(citePart))], "the text").toEqual(text);
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.variables",
      says: "--bq-bd and --bq-icon-color given through vars win over color, each for its own part",
      about: "variable --bq-icon-color",
      fixture: full({
        color: "red",
        vars: () => ({ root: { "--bq-bd": salmon, "--bq-icon-color": olive } }),
      }),
      assert: ({ root, at }) => {
        expect(lineOf(root), "line").toBe(salmon);
        expect(inkOf(at(iconPart)), "icon").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Blockquote.layout.right-to-left",
      says: "in a right-to-left page the line and the space beside it are on the right",
      about: "every part",
      fixture: full({ dir: "rtl" }),
      assert: ({ root }) => {
        expect(computed(root, "border-right-width"), "right").toBe("4px");
        expect(computed(root, "padding-right"), "the space beside it").toBe("16px");
        expect(computed(root, "border-left-width"), "left").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Blockquote.text-wrap.value",
      says: "textWrap sets the text-wrap of the quote, wrap unless given",
      about: "prop textWrap",
      fixture: full(),
      assert: ({ root, update }) => {
        expect(computed(root, "text-wrap"), "none").toBe("wrap");
        update({ textWrap: "balance" });
        expect(computed(root, "text-wrap"), "balance").toBe("balance");
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-size.variable",
      says: "--bq-icon-size given through vars wins over iconSize",
      about: "variable --bq-icon-size",
      fixture: full({ iconSize: 40, vars: () => ({ root: { "--bq-icon-size": "20px" } }) }),
      assert: ({ at }) => {
        expect(computed(at(iconPart), "width"), "width").toBe("20px");
      },
      status: "holds",
    },
    {
      id: "Blockquote.text-wrap.variable",
      says: "--bq-text-wrap given through vars wins over textWrap",
      about: "variable --bq-text-wrap",
      fixture: full({
        textWrap: "nowrap",
        vars: () => ({ root: { "--bq-text-wrap": "balance" } }),
      }),
      assert: ({ root }) => {
        expect(computed(root, "text-wrap"), "text-wrap").toBe("balance");
      },
      status: "holds",
    },
  ],
};
