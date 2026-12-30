import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  fixture,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type Props, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["color", "size", "radius", "withShadow", "children", "component", "renderRoot"],
  parts: ["root", "alphaOverlay", "shadowOverlay", "colorOverlay", "childrenOverlay"],
  variables: ["--cs-radius", "--cs-size"],
  exports: [],
} as const satisfies Reference;

const content = "$$";

const { salmon, olive } = testColours;

const emptySwatch = (props: Props = {}) => unbuilt("ColorSwatch", { color: salmon, ...props });

const swatch = (props: Props = {}) => emptySwatch({ children: content, ...props });

const boxOf = (element: Element) => {
  const { width, height } = element.getBoundingClientRect();
  return { width, height };
};

const square = (length: number) => ({ width: length, height: length });

const alphaPart = { part: "alphaOverlay" } as const;
const shadowPart = { part: "shadowOverlay" } as const;
const colorPart = { part: "colorOverlay" } as const;
const childrenPart = { part: "childrenOverlay" } as const;
const overlays = [alphaPart, shadowPart, colorPart, childrenPart] as const;

const paintOf = (element: Element) => computed(element, "background-color");

export const colorSwatchSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ColorSwatch",
      reference,
      fixture: swatch,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("ColorSwatch", swatch),
    {
      id: "ColorSwatch.layout.overlays",
      says: "the root is a 28px circle, and each overlay covers it with the same corners",
      about: "every part",
      fixture: swatch(),
      assert: ({ root, at }) => {
        expect(boxOf(root), "root").toEqual(square(28));
        for (const overlay of overlays) {
          const element = at(overlay);
          expect(element.localName, `${overlay.part} tag`).toBe("span");
          expect(boxOf(element), overlay.part).toEqual(square(28));
          expect(
            Number.parseFloat(computed(element, "border-top-left-radius")),
            `${overlay.part} corner`,
          ).toBeGreaterThanOrEqual(14);
        }
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.layout.order",
      says: "the colour paints over the checkerboard, the inner line over the colour and the children over the line, by their order alone, so nothing later on the page lies between them",
      about: "every part",
      fixture: swatch(),
      assert: ({ root, at }) => {
        const inOrder = [alphaPart, colorPart, shadowPart, childrenPart].map((overlay) =>
          at(overlay),
        );
        expect([...root.children], "document order").toEqual(inOrder);
        for (const element of inOrder) expect(computed(element, "z-index"), "z-index").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.color.value",
      says: "color paints the colour part, and only it",
      about: "prop color",
      fixture: swatch(),
      assert: ({ root, at, update }) => {
        expect(paintOf(at(colorPart)), "color").toBe(salmon);
        expect(paintOf(root), "the root").toBe("rgba(0, 0, 0, 0)");
        update({ color: olive });
        expect(paintOf(at(colorPart)), "another color").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.color.formats",
      says: "color takes a hex, hsl or oklch colour, a CSS colour name and a custom property",
      about: "prop color",
      fixture: swatch({ style: { "--spec-colour": olive } }),
      assert: ({ at, update }) => {
        for (const color of ["#00ff00", "hsl(240, 100%, 50%)", "oklch(0.7 0.1 200)", "teal"]) {
          update({ color });
          expect(paintOf(at(colorPart)), color).toBe(computedAs("background-color", color));
        }
        update({ color: "var(--spec-colour)" });
        expect(paintOf(at(colorPart)), "a custom property").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.color.invalid",
      says: "a color that is no CSS colour, or blank, takes the colour before it away and shows the checkerboard",
      about: "prop color",
      fixture: swatch(),
      assert: ({ at, update }) => {
        for (const color of [
          "nope",
          "blue.6",
          "#12",
          " ",
          "#fff)",
          "red !important",
          "rgb(1, 2, 3",
        ]) {
          update({ color: olive });
          expect(paintOf(at(colorPart)), `before ${color}`).toBe(olive);
          update({ color });
          expect(paintOf(at(colorPart)), color).toBe("rgba(0, 0, 0, 0)");
        }
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.color.translucent",
      says: "a translucent color keeps its alpha over a checkerboard",
      about: "prop color",
      fixture: swatch({ color: "rgba(0, 56, 13, 0.2)" }),
      assert: ({ at }) => {
        expect(paintOf(at(colorPart)), "color").toBe("rgba(0, 56, 13, 0.2)");
        expect(computed(at(alphaPart), "background-image"), "checkerboard").toContain("gradient(");
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.color.over-styles",
      says: "color wins over a background that styles gives the colour part, whose other declarations stay",
      about: "prop color",
      fixture: swatch({
        styles: { colorOverlay: { "background-color": olive, opacity: "0.5" } },
      }),
      assert: ({ at }) => {
        expect(paintOf(at(colorPart)), "background").toBe(salmon);
        expect(computed(at(colorPart), "opacity"), "opacity").toBe("0.5");
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.size.length",
      says: "size sets the width and the height, a number as pixels, and holds them in a narrow flex row",
      about: "prop size",
      fixture: swatch({ size: 40 }),
      assert: ({ root, container, update }) => {
        expect(boxOf(root), "a number").toEqual(square(40));
        update({ size: "3rem" });
        expect(boxOf(root), "a length").toEqual(square(48));
        update({ size: "20" });
        expect(boxOf(root), "a string of digits").toEqual(square(20));
        update({ size: 40 });
        container.style.display = "flex";
        container.style.width = "10px";
        expect(boxOf(root), "in a narrow flex row").toEqual(square(40));
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.size.variable",
      says: "size is written to --cs-size in rem",
      about: "variable --cs-size",
      fixture: swatch({ size: 40 }),
      assert: ({ root }) => {
        expect(computedAs("width", computed(root, "--cs-size")), "variable").toBe("40px");
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.radius.length",
      says: "radius rounds the root and every overlay, a number as pixels",
      about: "prop radius",
      fixture: swatch({ radius: 5 }),
      assert: ({ root, at, update }) => {
        const corners = () =>
          [root, ...overlays.map((overlay) => at(overlay))].map((element) =>
            computed(element, "border-top-left-radius"),
          );
        expect(new Set(corners()), "a number").toEqual(new Set(["5px"]));
        update({ radius: "0.5rem" });
        expect(new Set(corners()), "a length").toEqual(new Set(["8px"]));
        update({ radius: 0 });
        expect(new Set(corners()), "0").toEqual(new Set(["0px"]));
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.radius.scale",
      says: "radius takes each key of the radius scale",
      about: "variable --cs-radius",
      fixture: swatch(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.nested.variables",
      says: "a ColorSwatch inside one with a size and a radius keeps its own default size and corners",
      about: "every part",
      fixture: unbuilt("ColorSwatch", { color: salmon, size: 80, radius: 5 }, [
        unbuilt("ColorSwatch", { color: olive, "data-inner": "" }),
      ]),
      assert: ({ root }) => {
        const inner = root.querySelector("[data-inner]");
        if (inner === null) throw new Error("The outer ColorSwatch holds no inner one.");
        expect(boxOf(inner), "inner size").toEqual(square(28));
        expect(
          Number.parseFloat(computed(inner, "border-top-left-radius")),
          "inner corner",
        ).toBeGreaterThanOrEqual(14);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.shadow.toggles",
      says: "the inner line is drawn unless withShadow is false",
      about: "prop withShadow",
      fixture: swatch({ withShadow: false }),
      assert: ({ all, at, update }) => {
        expect(all(shadowPart), "withShadow={false}").toHaveLength(0);
        update({ withShadow: true });
        expect(computed(at(shadowPart), "box-shadow"), "withShadow").toContain("inset");
        update({ withShadow: false });
        expect(all(shadowPart), "withShadow={false} again").toHaveLength(0);
        update({ withShadow: undefined });
        expect(all(shadowPart), "no withShadow").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.root.children",
      says: "children render in the middle of the swatch, in the part over the colour",
      about: "prop children",
      fixture: fixture("ColorSwatch", { color: salmon, size: 80 }, content),
      assert: ({ root, at }) => {
        const holder = at(childrenPart);
        expect(root.textContent, "children").toBe(content);
        expect(holder.textContent, "children part").toBe(content);
        expect(
          [computed(holder, "align-items"), computed(holder, "justify-content")],
          "centring",
        ).toEqual(["center", "center"]);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.component.default",
      says: "with no component the root is a div with no role and no name",
      about: "prop component",
      fixture: emptySwatch(),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
        expect(root.hasAttribute("role"), "role").toBe(false);
        expect(root.hasAttribute("aria-label"), "aria-label").toBe(false);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.component.element",
      says: 'component="button" renders the root as a button of the same size with no border, that keeps the type it is given and takes the font around it',
      about: "prop component",
      fixture: swatch({ component: "button", type: "button" }),
      assert: ({ root, container, update }) => {
        container.style.fontFamily = "Georgia";
        expect(root.localName, "component").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(boxOf(root), "size").toEqual(square(28));
        expect(computed(root, "border-top-width"), "border").toBe("0px");
        expect(computed(root, "font-family"), "font").toBe("Georgia");
        update({ size: 4 });
        expect(boxOf(root), "a small size").toEqual(square(4));
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.component.function",
      says: "component given a function renders what it returns, given the attributes and class ColorSwatch puts on its root",
      about: "prop component",
      fixture: swatch({ component: elementRoot("article"), "data-given": "given" }),
      assert: ({ root, classOf }) => {
        expect(root.localName, "the root").toBe("article");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.render-root.carries",
      says: "the root renderRoot returns carries the attributes and the size ColorSwatch gives it",
      about: "prop renderRoot",
      fixture: swatch({ renderRoot: linkRoot, size: 40, "data-given": "given" }),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(boxOf(root), "size").toEqual(square(40));
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.accessibility.button",
      says: "a swatch that is a button, named by aria-label or by its children, has no accessibility violation",
      about: "every part",
      fixture: emptySwatch({ component: "button", type: "button", "aria-label": "Red" }),
      assert: async ({ update, axe }) => {
        expect(await axe(), "named by aria-label").toEqual([]);
        update({ "aria-label": undefined, color: "#ffffff", children: "White" });
        expect(await axe(), "named by its children").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.accessibility.image",
      says: "a swatch that is an image named by aria-label has no accessibility violation",
      about: "every part",
      fixture: emptySwatch({ role: "img", "aria-label": "Salmon" }),
      assert: async ({ axe }) => {
        expect(await axe(), "an image").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "ColorSwatch.forced-colors.kept",
      says: "the colour part keeps its colour and the checkerboard its pattern when the system forces its own colours, in an engine that has forced-color-adjust",
      about: "prop color",
      fixture: swatch(),
      assert: ({ at }) => {
        const kept = CSS.supports("forced-color-adjust", "none") ? "none" : "";
        expect(computed(at(colorPart), "forced-color-adjust"), "colour").toBe(kept);
        expect(computed(at(alphaPart), "forced-color-adjust"), "checkerboard").toBe(kept);
      },
      status: "holds",
    },
  ],
};
