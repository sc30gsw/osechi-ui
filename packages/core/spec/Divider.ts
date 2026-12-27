import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["color", "size", "variant", "label", "labelPosition", "orientation"],
  parts: ["root", "label"],
  variables: ["--divider-color", "--divider-border-style", "--divider-size"],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const { salmon, olive } = testColours;

const text = "Or continue with";

const divider = (props: Parameters<typeof fixture<"Divider">>[1] = {}) => fixture("Divider", props);

const labelled = (props: Props = {}) => unbuilt("Divider", { label: text, ...props });

const inARow = (props: Props) =>
  unbuilt("Box", { display: "flex", h: 50, style: { "align-items": "center" } }, [
    unbuilt("Divider", { "data-divider": "", ...props }),
  ]);

function found(container: HTMLElement, selector: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`the fixture renders no ${selector}`);
  return element;
}

const top = (element: Element, pseudo?: "::before" | "::after") => {
  const style = getComputedStyle(element, pseudo);
  return [style.borderTopWidth, style.borderTopStyle, style.borderTopColor];
};

const nameOf = (root: HTMLElement) =>
  root.getAttribute("aria-label") ??
  document.getElementById(root.getAttribute("aria-labelledby") ?? "")?.textContent;

const thicknesses = { xs: "1px", sm: "2px", md: "3px", lg: "4px", xl: "5px" } as const;

export const dividerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Divider",
      reference,
      fixture: labelled,
      statuses: {
        parts: "holds",
        mod: "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("Divider", (props) => unbuilt("Divider", props)),
    {
      id: "Divider.orientation.data",
      says: "data-orientation is horizontal unless orientation is vertical",
      about: "prop orientation",
      fixture: divider(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-orientation"), "no orientation").toBe("horizontal");
        update({ orientation: "vertical" });
        expect(root.getAttribute("data-orientation"), "vertical").toBe("vertical");
        update({ orientation: "horizontal" });
        expect(root.getAttribute("data-orientation"), "horizontal").toBe("horizontal");
      },
      status: "holds",
    },
    {
      id: "Divider.orientation.aria",
      says: 'the root is a div with role="separator" whose aria-orientation follows orientation, and it takes no focus',
      about: "prop orientation",
      fixture: divider(),
      assert: ({ root, update }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.getAttribute("role"), "role").toBe("separator");
        expect(root.hasAttribute("tabindex"), "tabindex").toBe(false);
        expect(root.getAttribute("aria-orientation"), "no orientation").toBe("horizontal");
        update({ orientation: "vertical" });
        expect(root.getAttribute("aria-orientation"), "vertical").toBe("vertical");
      },
      status: "holds",
    },
    {
      id: "Divider.orientation.horizontal-line",
      says: "a horizontal divider is a line across the top of the root, as wide as its parent and as high as the line",
      about: "prop orientation",
      fixture: unbuilt("Box", { w: 200 }, [unbuilt("Divider", { "data-divider": "" })]),
      assert: ({ container }) => {
        const root = found(container, "[data-divider]");
        expect(top(root).slice(0, 2), "the top").toEqual(["1px", "solid"]);
        expect(computed(root, "border-left-width"), "the start").toBe("0px");
        const { width, height } = root.getBoundingClientRect();
        expect([width, height], "its box").toEqual([200, 1]);
      },
      status: "holds",
    },
    {
      id: "Divider.orientation.vertical-line",
      says: "a vertical divider is a line at the start of the root, as high as the row it is in though the row centres its items",
      about: "prop orientation",
      fixture: inARow({ orientation: "vertical", size: "md" }),
      assert: ({ container }) => {
        const root = found(container, "[data-divider]");
        expect(computed(root, "border-left-width"), "the start").toBe("3px");
        expect(computed(root, "border-left-style"), "its style").toBe("solid");
        expect(computed(root, "border-top-width"), "the top").toBe("0px");
        const { width, height } = root.getBoundingClientRect();
        expect([width, height], "its box").toEqual([3, 50]);
      },
      status: "holds",
    },
    {
      id: "Divider.orientation.vertical-right-to-left",
      says: "in a right-to-left page a vertical line is at the right, its start",
      about: "prop orientation",
      fixture: { ...divider({ orientation: "vertical" }), pageDir: "rtl" },
      assert: ({ root }) => {
        expect(computed(root, "border-right-width"), "the right").toBe("1px");
        expect(computed(root, "border-left-width"), "the left").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Divider.size.scale",
      says: "each size from xs to xl draws a line of 1 to 5 pixels, and no size one of 1",
      about: "prop size",
      fixture: divider(),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-width"), "no size").toBe("1px");
        for (const [size, thickness] of Object.entries(thicknesses)) {
          update({ size });
          expect(computed(root, "border-top-width"), size).toBe(thickness);
        }
      },
      status: "holds",
    },
    {
      id: "Divider.size.value",
      says: "a size of 10 or of digits is that many pixels, written in rem, and a CSS length is that length",
      about: "variable --divider-size",
      fixture: divider({ size: 10 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--divider-size"), "a number").toBe(pixelsInRem(10));
        expect(computed(root, "border-top-width"), "a number").toBe("10px");
        update({ size: "7" });
        expect(computed(root, "border-top-width"), "digits").toBe("7px");
        update({ size: "0.5rem" });
        expect(computed(root, "border-top-width"), "a length").toBe("8px");
      },
      status: "holds",
    },
    {
      id: "Divider.size.given-box",
      says: "the line is inside a height or a width that a style prop gives the root",
      about: "prop size",
      fixture: divider({ size: 3, h: 4 }),
      assert: ({ root, update }) => {
        expect(root.getBoundingClientRect().height, "a height of 4").toBe(4);
        update({ orientation: "vertical", h: undefined, w: 20 });
        expect(root.getBoundingClientRect().width, "a width of 20").toBe(20);
      },
      status: "holds",
    },
    {
      id: "Divider.variant.style",
      says: "variant draws the line dashed, dotted or solid, on the root and on both sides of a label",
      about: "prop variant",
      fixture: divider(),
      assert: ({ root, at, update }) => {
        for (const variant of ["dashed", "dotted", "solid"]) {
          update({ variant, label: undefined });
          expect(computed(root, "border-top-style"), variant).toBe(variant);
          expect(computed(root, "--divider-border-style"), "the variable").toBe(variant);
          update({ label: text });
          const label = at({ part: "label" });
          expect(top(label, "::before")[1], `${variant} before the label`).toBe(variant);
          expect(top(label, "::after")[1], `${variant} after the label`).toBe(variant);
        }
      },
      status: "holds",
    },
    {
      id: "Divider.color.value",
      says: "color draws the line in any CSS colour, on both sides of a label too, and a blank one leaves the default",
      about: "prop color",
      fixture: divider(),
      assert: ({ root, at, update }) => {
        const line = () => computed(root, "border-top-color");
        const own = line();
        update({ color: " " });
        expect(line(), "a blank colour").toBe(own);
        update({ color: salmon });
        expect(line(), "a CSS colour").toBe(salmon);
        update({ label: text });
        const label = at({ part: "label" });
        expect(top(label, "::before")[2], "before the label").toBe(salmon);
        expect(top(label, "::after")[2], "after the label").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Divider.color.theme",
      says: "color takes a palette at the theme's primaryShade, or the shade it names, and dimmed is the colour that c takes by that name",
      about: "variable --divider-color",
      fixture: {
        ...unbuilt("Divider", { color: "brand" }),
        provider: {
          unbuilt: {
            theme: {
              primaryShade: 3,
              colors: {
                brand: Array.from({ length: 10 }, (_, shade) => (shade === 3 ? olive : salmon)),
              },
            },
          },
        },
      },
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-color"), "a palette").toBe(olive);
        update({ color: "brand.5" });
        expect(computed(root, "border-top-color"), "a shade").toBe(salmon);
        update({ color: "dimmed", c: "dimmed" });
        expect(computed(root, "border-top-color"), "dimmed").toBe(computed(root, "color"));
      },
      status: "holds",
    },
    {
      id: "Divider.label.content",
      says: "a label is a span on the line, and data-with-label is on the root and the root draws no line of its own while there is one",
      about: "prop label",
      fixture: labelled(),
      assert: ({ root, at, parts, update }) => {
        const label = at({ part: "label" });
        expect(label.localName, "element").toBe("span");
        expect(root.textContent, "text").toBe(text);
        expect(root.hasAttribute("data-with-label"), "data-with-label").toBe(true);
        expect(computed(root, "border-top-style"), "the root's line").toBe("none");
        update({ label: undefined });
        expect(parts(), "parts with no label").toEqual(["root"]);
        expect(root.hasAttribute("data-with-label"), "no label").toBe(false);
        expect(computed(root, "border-top-style"), "the line comes back").toBe("solid");
      },
      status: "holds",
    },
    {
      id: "Divider.label.nothing",
      says: "a label of false, null or an empty string is no label, and 0 is one",
      about: "prop label",
      fixture: labelled(),
      assert: ({ root, parts, update }) => {
        for (const label of [false, null, ""]) {
          update({ label });
          expect(parts(), `a label of ${JSON.stringify(label)}`).toEqual(["root"]);
        }
        update({ label: 0 });
        expect(parts(), "a label of 0").toEqual(["label", "root"]);
        expect(root.textContent, "a label of 0").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Divider.label.vertical",
      says: "a vertical divider shows no label and takes no name from it, and draws its line",
      about: "prop label",
      fixture: labelled({ orientation: "vertical" }),
      assert: ({ root, parts, update }) => {
        expect(parts(), "vertical").toEqual(["root"]);
        expect(root.hasAttribute("data-with-label"), "data-with-label").toBe(false);
        expect(root.hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
        expect(computed(root, "border-left-style"), "the vertical line").toBe("solid");
        update({ orientation: "horizontal" });
        expect(parts(), "horizontal").toEqual(["label", "root"]);
        expect(nameOf(root), "its name").toBe(text);
      },
      status: "holds",
    },
    {
      id: "Divider.label.name",
      says: "a divider with a label is named by it, and one without a label has no name",
      about: "prop label",
      fixture: labelled(),
      assert: async ({ root, update, axe }) => {
        expect(nameOf(root), "with a label").toBe(text);
        expect(await axe(), "accessibility").toEqual([]);
        update({ label: undefined });
        expect(root.hasAttribute("aria-labelledby"), "without a label").toBe(false);
      },
      status: "holds",
      decision: "Q80",
    },
    {
      id: "Divider.label.name-given",
      says: "a given aria-label or aria-labelledby, as a prop or in attributes, names the divider in place of the label",
      about: "prop label",
      fixture: labelled({ "aria-label": "Given" }),
      assert: ({ root, update }) => {
        const names = () => [root.getAttribute("aria-label"), root.getAttribute("aria-labelledby")];
        expect(names(), "aria-label").toEqual(["Given", null]);
        update({ "aria-label": undefined, "aria-labelledby": "heading" });
        expect(names(), "aria-labelledby").toEqual([null, "heading"]);
        update({
          "aria-labelledby": undefined,
          attributes: { root: { "aria-label": "Attributed" } },
        });
        expect(names(), "attributes").toEqual(["Attributed", null]);
      },
      status: "holds",
      decision: "Q80",
    },
    {
      id: "Divider.label.id",
      says: "the name follows an id that attributes gives the label, and a blank one leaves the label its own",
      about: "part label",
      fixture: labelled({ attributes: { label: { id: "spec-label" } } }),
      assert: ({ root, at, update }) => {
        expect(at({ part: "label" }).id, "the label's id").toBe("spec-label");
        expect(root.getAttribute("aria-labelledby"), "aria-labelledby").toBe("spec-label");
        update({ attributes: { label: { id: "" } } });
        expect(nameOf(root), "the name with a blank id").toBe(text);
      },
      status: "holds",
    },
    {
      id: "Divider.label-position.data",
      says: "labelPosition writes data-position on the label, and none is written when it is not given",
      about: "prop labelPosition",
      fixture: labelled(),
      assert: ({ at, update }) => {
        const label = at({ part: "label" });
        expect(label.hasAttribute("data-position"), "not given").toBe(false);
        for (const labelPosition of ["left", "center", "right"]) {
          update({ labelPosition });
          expect(label.getAttribute("data-position"), labelPosition).toBe(labelPosition);
        }
      },
      status: "holds",
    },
    {
      id: "Divider.label-position.lines",
      says: "the line runs on both sides of the label, only after it on the left and only before it on the right",
      about: "prop labelPosition",
      fixture: labelled(),
      assert: ({ at, update }) => {
        const label = at({ part: "label" });
        const drawn = () =>
          (["::before", "::after"] as const).map(
            (side) => getComputedStyle(label, side).display !== "none",
          );
        const width = (side: "::before" | "::after") =>
          Number.parseFloat(getComputedStyle(label, side).width);
        expect(drawn(), "not given").toEqual([true, true]);
        expect(width("::before"), "both sides alike").toBeCloseTo(width("::after"), 1);
        expect(width("::before"), "a line").toBeGreaterThan(0);
        update({ labelPosition: "left" });
        expect(drawn(), "left").toEqual([false, true]);
        update({ labelPosition: "center" });
        expect(drawn(), "center").toEqual([true, true]);
        update({ labelPosition: "right" });
        expect(drawn(), "right").toEqual([true, false]);
      },
      status: "holds",
    },
    {
      id: "Divider.role.given",
      says: "a given role takes the place of separator, with no aria-orientation and no name from the label, and the line stays",
      about: "every part",
      fixture: divider({ role: "presentation", orientation: "vertical" }),
      assert: async ({ root, axe, update }) => {
        expect(root.getAttribute("role"), "role").toBe("presentation");
        expect(root.hasAttribute("aria-orientation"), "aria-orientation").toBe(false);
        expect(computed(root, "border-left-width"), "the line").toBe("1px");
        update({ orientation: "horizontal", label: text });
        expect(root.hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
        expect(await axe(), "accessibility").toEqual([]);
        update({ role: undefined, label: undefined });
        expect(root.getAttribute("role"), "no role").toBe("separator");
      },
      status: "holds",
    },
    {
      id: "Divider.nested.own-look",
      says: "a divider inside another's label keeps its own colour, style and thickness",
      about: "variable --divider-border-style",
      fixture: labelled({ color: salmon, variant: "dashed", size: "xl" }),
      assert: ({ at, beside }) => {
        const inner = beside(unbuilt("Divider", { "data-inner": "" }));
        const element = found(document.body, "[data-inner]");
        const alone = top(element);
        at({ part: "label" }).append(element);
        expect(top(element), "inside").toEqual(alone);
        inner.unmount();
      },
      status: "holds",
    },
    {
      id: "Divider.unstyled.keeps",
      says: "unstyled draws no line and keeps the role, the data attributes, the label and its name",
      about: "every part",
      fixture: labelled({ unstyled: true, labelPosition: "left" }),
      assert: ({ root, at }) => {
        const label = at({ part: "label" });
        expect(getComputedStyle(label, "::after").content, "the line").toBe("none");
        expect(root.getAttribute("role"), "role").toBe("separator");
        expect(root.getAttribute("data-orientation"), "data-orientation").toBe("horizontal");
        expect(root.hasAttribute("data-with-label"), "data-with-label").toBe(true);
        expect(label.getAttribute("data-position"), "data-position").toBe("left");
        expect(nameOf(root), "the name").toBe(text);
      },
      status: "holds",
    },
  ],
};
