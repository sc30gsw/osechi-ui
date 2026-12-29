import { expect } from "vite-plus/test";
import { brandShades, computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["icon", "iconPosition", "iconSize", "color", "cite", "textWrap"],
  parts: ["root", "icon", "cite"],
  variables: [
    "--bq-bd",
    "--bq-icon-color",
    "--bq-icon-contrast",
    "--bq-icon-size",
    "--bq-text-wrap",
  ],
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
const fillOf = (element: Element) => computed(element, "background-color");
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
      says: "the root is a blockquote that holds the icon, the quote and the source, with the source under the quote",
      about: "every part",
      fixture: full(),
      assert: ({ root, at }) => {
        expect(root.localName, "root").toBe("blockquote");
        expect(root.textContent, "in order").toBe("iQuoteSource");
        expect(at(iconPart).localName, "icon").toBe("span");
        const cite = at(citePart);
        expect(cite.localName, "cite").toBe("cite");
        expect(
          cite.getBoundingClientRect().top - root.getBoundingClientRect().top,
          "a line of the quote lies over the source",
        ).toBeGreaterThanOrEqual(28);
      },
      status: "holds",
    },
    {
      id: "Blockquote.layout.gaps",
      says: "8px lie between the quote and the source, the source is upright, and a root without an icon has no margin of its own",
      about: "every part",
      fixture: full(),
      assert: ({ root, at, update }) => {
        expect(computed(at(citePart), "margin-top"), "over the source").toBe("8px");
        expect(computed(at(citePart), "font-style"), "source").toBe("normal");
        update({ icon: undefined });
        expect(computed(root, "margin"), "root").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-position.line",
      says: "iconPosition line puts the icon in a circle on the middle of the line, where it adds no height unless its circle is higher than the text, and reaches neither past the start of the box around the quote nor over the text, whatever its size and the writing direction",
      about: "prop iconPosition",
      fixture: fixture("Box", { w: 320 }, [full({ "data-quote": "", iconPosition: "line" })]),
      assert: ({ container }) => {
        const root = container.querySelector<HTMLElement>("[data-quote]");
        const icon = root?.querySelector("span");
        const box = root?.parentElement;
        if (!root || !icon || !box) throw new Error("the fixture renders no icon");
        const middleOf = (from: number, to: number) => (from + to) / 2;
        for (const direction of ["ltr", "rtl"]) {
          box.dir = direction;
          for (const size of ["24px", "48px", "2em"]) {
            root.style.setProperty("--bq-icon-size", size);
            const quote = root.getBoundingClientRect();
            const circle = icon.getBoundingClientRect();
            const around = box.getBoundingClientRect();
            const line = direction === "ltr" ? quote.left + 2 : quote.right - 2;
            const at = `${direction}, ${size}`;
            expect(middleOf(circle.left, circle.right), `across, ${at}`).toBeCloseTo(line, 1);
            expect(middleOf(circle.top, circle.bottom), `down, ${at}`).toBeCloseTo(
              middleOf(quote.top, quote.bottom),
              1,
            );
            expect(circle.width, `a circle, ${at}`).toBeCloseTo(circle.height, 1);
            expect(quote.height, `height, ${at}`).toBe(64);
            const padding = Number.parseFloat(computed(root, "padding-inline-start"));
            const past =
              direction === "ltr" ? around.left - circle.left : circle.right - around.right;
            expect(past, `past the box, ${at}`).toBeLessThanOrEqual(0.1);
            expect(padding + 2, `the text, ${at}`).toBeGreaterThan(circle.width / 2);
          }
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-position.start",
      says: "iconPosition start puts the icon beside the first line in the colour itself, with no circle and no side line, takes no height from the quote, and is what an icon without a position, or with an unknown one, gets",
      about: "prop iconPosition",
      fixture: full({ color: salmon }),
      assert: ({ root, at, update }) => {
        const icon = at(iconPart);
        for (const iconPosition of ["start", undefined, "nope"]) {
          update({ iconPosition: "top" });
          update({ iconPosition });
          const { top, height } = icon.getBoundingClientRect();
          expect(
            {
              line: computed(root, "border-inline-start-width"),
              text: computed(root, "padding-inline-start"),
              circle: fillOf(icon),
              ink: inkOf(icon),
              middle: top + height / 2 - root.getBoundingClientRect().top,
              height: root.getBoundingClientRect().height,
            },
            String(iconPosition),
          ).toEqual({
            line: "0px",
            text: "36px",
            circle: "rgba(0, 0, 0, 0)",
            ink: salmon,
            middle: 18,
            height: 64,
          });
        }
        update({ icon: undefined });
        expect(computed(root, "border-inline-start-width"), "without an icon").toBe("4px");
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-position.top",
      says: "iconPosition top puts the icon above the quote in the colour itself, 8px away and beside the side line",
      about: "prop iconPosition",
      fixture: full({ iconPosition: "top", color: salmon }),
      assert: ({ root, at }) => {
        const icon = at(iconPart);
        expect(computed(root, "border-inline-start-width"), "line").toBe("4px");
        expect(inkOf(icon), "icon").toBe(salmon);
        expect(fillOf(icon), "no circle").toBe("rgba(0, 0, 0, 0)");
        expect(computed(icon, "margin-bottom"), "under the icon").toBe("8px");
        expect(root.getBoundingClientRect().height, "the icon adds its height").toBe(96);
      },
      status: "holds",
    },
    {
      id: "Blockquote.icon-size.room",
      says: "a quote of one line makes room for a large icon, which covers nothing above or below it",
      about: "prop iconSize",
      fixture: quote({ icon: "i", iconSize: 48 }),
      assert: ({ root, at, update }) => {
        for (const iconPosition of ["start", "line", "top"]) {
          update({ iconPosition });
          const around = root.getBoundingClientRect();
          const icon = at(iconPart).getBoundingClientRect();
          expect(icon.top - around.top, `above, ${iconPosition}`).toBeGreaterThanOrEqual(-0.1);
          expect(around.bottom - icon.bottom, `below, ${iconPosition}`).toBeGreaterThanOrEqual(
            -0.1,
          );
        }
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
      says: "iconSize gives the icon's width, height and font size inside its circle, 24 unless given or empty",
      about: "prop iconSize",
      fixture: full({ iconPosition: "line" }),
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
      says: "with the icon on the line, a palette gives the line its shade 3 and the circle its shade 6, a shade gives both that shade, with the icon elsewhere the icon of a palette of the library is shade 9 and the line shade 6, and no color is the primary palette",
      about: "prop color",
      fixture: full({ iconPosition: "line" }),
      assert: ({ root, at, update }) => {
        const painted = () => [lineOf(root), fillOf(at(iconPart))];
        const none = painted();
        for (const palette of ["primary", "red"]) {
          update({ color: palette });
          const [line, icon] = painted();
          update({ color: `${palette}.3` });
          expect(painted(), `${palette}.3`).toEqual([line, line]);
          update({ color: `${palette}.6` });
          expect(painted(), `${palette}.6`).toEqual([icon, icon]);
          expect(icon, `${palette} has two shades`).not.toBe(line);
          if (palette === "primary") expect(none, "no color").toEqual([line, icon]);
          else expect(none, "another palette").not.toEqual([line, icon]);
          update({ color: `${palette}.9`, iconPosition: "start" });
          const reads = inkOf(at(iconPart));
          expect(reads, `${palette} has a shade that reads`).not.toBe(icon);
          for (const iconPosition of ["start", "top"]) {
            update({ color: palette, iconPosition });
            expect(inkOf(at(iconPart)), `${palette}, ${iconPosition}`).toBe(reads);
          }
          expect(lineOf(root), `${palette}, the line`).toBe(icon);
          update({ icon: undefined });
          expect(lineOf(root), `${palette}, no icon`).toBe(icon);
          update({ icon: "i", iconPosition: "line" });
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.one-list",
      says: "beside or above the quote, the icon takes the theme's primaryShade of a palette that is a list of the theme's colors, whose shades are the same in both schemes, and of the primary palette when it names one",
      about: "variable --bq-icon-color",
      fixture: {
        ...full({ color: "brand" }),
        provider: {
          props: {
            theme: {
              primaryColor: "brand",
              primaryShade: 4,
              colors: { brand: brandShades },
            },
          },
        },
      },
      assert: ({ at, update }) => {
        for (const palette of ["brand", "primary"]) {
          update({ color: `${palette}.4` });
          const shown = inkOf(at(iconPart));
          update({ color: `${palette}.9` });
          expect(inkOf(at(iconPart)), `${palette} has two shades`).not.toBe(shown);
          for (const iconPosition of ["start", "top"]) {
            update({ color: palette, iconPosition });
            expect(inkOf(at(iconPart)), `${palette}, ${iconPosition}`).toBe(shown);
          }
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.primary-shade",
      says: "without a color the circle of the icon, and the line of a quote without one, take the theme's primaryShade",
      about: "variable --bq-icon-color",
      fixture: {
        ...full({ iconPosition: "line" }),
        provider: { props: { theme: { primaryShade: 9 } } },
      },
      assert: ({ root, at, update }) => {
        const circle = fillOf(at(iconPart));
        update({ color: "primary.9" });
        expect(fillOf(at(iconPart)), "shade 9").toBe(circle);
        update({ color: "primary.6" });
        expect(fillOf(at(iconPart)), "shade 6").not.toBe(circle);
        update({ color: undefined, icon: undefined });
        expect(lineOf(root), "the line of a quote without an icon").toBe(circle);
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.invalid",
      says: "a color that is empty or names no colour paints the line and the circle as no color does",
      about: "prop color",
      fixture: full({ iconPosition: "line" }),
      assert: ({ root, at, update }) => {
        const none = [lineOf(root), fillOf(at(iconPart))];
        for (const color of ["", "nope", "red.12"]) {
          update({ color });
          expect([lineOf(root), fillOf(at(iconPart))], JSON.stringify(color)).toEqual(none);
        }
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.css",
      says: "a CSS colour paints the line and the circle of the icon, gives the icon black on a light one, and leaves the quote and the source as they are",
      about: "prop color",
      fixture: full({ color: salmon, iconPosition: "line" }),
      assert: ({ root, at, update }) => {
        expect(lineOf(root), "line").toBe(salmon);
        expect(fillOf(at(iconPart)), "circle").toBe(salmon);
        expect(inkOf(at(iconPart)), "icon").toBe("rgb(0, 0, 0)");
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
      about: "variable --bq-bd",
      fixture: full({
        color: "red",
        iconPosition: "line",
        vars: () => ({ root: { "--bq-bd": salmon, "--bq-icon-color": olive } }),
      }),
      assert: ({ root, at }) => {
        expect(lineOf(root), "line").toBe(salmon);
        expect(fillOf(at(iconPart)), "icon").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Blockquote.color.contrast",
      says: "on the circle of a light colour the icon is white where the theme's autoContrast is off, and the colour of --bq-icon-contrast given through vars",
      about: "variable --bq-icon-contrast",
      fixture: {
        ...full({ color: salmon, iconPosition: "line" }),
        provider: { props: { theme: { autoContrast: false } } },
      },
      assert: ({ at, update }) => {
        expect(inkOf(at(iconPart)), "autoContrast off").toBe("rgb(255, 255, 255)");
        update({ vars: () => ({ root: { "--bq-icon-contrast": olive } }) });
        expect(inkOf(at(iconPart)), "through vars").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Blockquote.layout.right-to-left",
      says: "in a right-to-left page the line and the space beside it are on the right",
      about: "every part",
      fixture: full({ dir: "rtl", iconPosition: "top" }),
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
      fixture: full({ iconPosition: "top" }),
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
