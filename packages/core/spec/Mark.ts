import { expect } from "vite-plus/test";
import {
  brandShades,
  computed,
  fixture,
  painted,
  paletteNames,
  pickedText,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  type PropsOf,
  type Props,
  type Reference,
  type Rendered,
  type Scheme,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["color"],
  parts: ["root"],
  variables: ["--mark-bg-light", "--mark-bg-dark"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type MarkEntry = FunctionEntry<typeof reference>;

const content = "Content";

const schemeAttribute = "data-osechi-color-scheme";

const thinLayerOf = (colour: string) => `oklch(from ${colour} l c h / 0.28)`;

const mark = (props: PropsOf<"Mark"> = {}) => fixture("Mark", props, content);

function readInEachScheme<T>(
  container: HTMLElement,
  read: (scheme: Scheme) => T,
): Record<Scheme, T> {
  const readIn = (scheme: Scheme) => {
    container.setAttribute(schemeAttribute, scheme);
    return read(scheme);
  };
  return { light: readIn("light"), dark: readIn("dark") };
}

type Given = Pick<Rendered, "root" | "container" | "update">;

function backgroundsOf({ root, container }: Pick<Rendered, "root" | "container">) {
  return readInEachScheme(container, () => computed(root, "background-color"));
}

function backgroundsWith(rendered: Given, props: Props): Record<Scheme, string> {
  rendered.update(props);
  return backgroundsOf(rendered);
}

function expectPalette(palette: string, rendered: Given, props: Props = { color: palette }): void {
  const light = backgroundsWith(rendered, { color: `${palette}.2` }).light;
  const solid = backgroundsWith(rendered, { color: `${palette}.6` }).dark;
  const dark = painted(rendered.container, thinLayerOf(solid));
  expect(dark, `${palette}, the layer and its shade`).not.toBe(solid);
  expect(backgroundsWith(rendered, props), palette).toEqual({ light, dark });
}

export const markSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Mark",
      reference,
      fixture: (props) => unbuilt("Mark", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Mark", (props) => unbuilt("Mark", props, content)),
    {
      id: "Mark.color.default",
      says: "a Mark with no color is a mark element over shade 2 of yellow in the light scheme and a thin layer of shade 6 in the dark",
      about: "prop color",
      fixture: mark(),
      assert: (rendered) => {
        expect(rendered.root.localName, "element").toBe("mark");
        expectPalette("yellow", rendered, { color: undefined });
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "Mark.color.palette",
      says: "a palette as color gives its shade 2 in the light scheme and a thin layer of its shade 6 in the dark, for every palette but monochrome and for primary",
      about: "prop color",
      fixture: mark(),
      assert: (rendered) => {
        for (const palette of [...paletteNames, "primary"]) {
          if (palette !== "monochrome") expectPalette(palette, rendered);
        }
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "Mark.color.monochrome",
      says: "monochrome as color is solid, black in the light scheme and white in the dark",
      about: "prop color",
      fixture: mark(),
      assert: (rendered) => {
        expect(backgroundsWith(rendered, { color: "monochrome" })).toEqual({
          light: painted(rendered.container, "oklch(0 0 0)"),
          dark: painted(rendered.container, "oklch(1 0 0)"),
        });
      },
      status: "holds",
    },
    {
      id: "Mark.color.shade",
      says: "a palette's shade as color is the background in both schemes",
      about: "prop color",
      fixture: unbuilt("Box", {}, [
        mark({ color: "orange.9" }),
        unbuilt("Box", { bg: "orange.9", "data-painted": "" }, content),
      ]),
      assert: ({ root, container }) => {
        const [marked, box] = ["mark", "[data-painted]"].map((selector) => {
          const found = root.querySelector<HTMLElement>(selector);
          if (found === null) throw new Error(`${selector} is missing`);
          return backgroundsOf({ root: found, container });
        });
        expect(marked).toEqual(box);
      },
      status: "holds",
    },
    {
      id: "Mark.color.css",
      says: "a CSS colour, white or black as color is the background in both schemes",
      about: "prop color",
      fixture: mark(),
      assert: ({ root, container, update }) => {
        for (const color of [
          "#fecd78",
          "rgb(1, 2, 3)",
          "hsl(200 50% 50% / 0.5)",
          "white",
          "black",
        ]) {
          update({ color });
          expect(backgroundsOf({ root, container }), color).toEqual({
            light: painted(container, color),
            dark: painted(container, color),
          });
        }
      },
      status: "holds",
    },
    {
      id: "Mark.color.theme-palette",
      says: "a palette of the theme's colors as color gives its shades as a palette of the library does",
      about: "prop color",
      fixture: {
        ...unbuilt("Mark", { color: "brand" }, content),
        provider: { props: { theme: { colors: { brand: brandShades } } } },
      },
      assert: ({ root, container, update }) => {
        expect(backgroundsOf({ root, container })).toEqual({
          light: painted(container, brandShades[2]),
          dark: painted(container, thinLayerOf(brandShades[6])),
        });
        update({ color: "brand.9" });
        expect(computed(root, "background-color"), "brand.9").toBe(
          painted(container, brandShades[9]),
        );
      },
      status: "holds",
    },
    {
      id: "Mark.color.blank",
      says: "a color of nothing but spaces counts as not given",
      about: "prop color",
      fixture: unbuilt("Mark", { color: " " }, content),
      assert: (rendered) => expectPalette("yellow", rendered, { color: " " }),
      status: "holds",
    },
    {
      id: "Mark.text.translucent",
      says: "the text on a translucent colour is black in the light scheme and white in the dark, where the page behind shows through",
      about: "prop color",
      fixture: mark({ color: "rgba(255, 90, 90, 0.2)" }),
      assert: ({ root, container }) => {
        expect(textOf(root), "light").toBe(pickedText.black);
        container.setAttribute(schemeAttribute, "dark");
        expect(textOf(root), "dark").toBe(pickedText.white);
      },
      status: "holds",
    },
    {
      id: "Mark.scheme.nested",
      says: "a Mark takes the shade of the nearest scheme, a light one inside a dark one included",
      about: "prop color",
      fixture: unbuilt("Box", { [schemeAttribute]: "dark" }, [
        fixture("Mark", { color: "teal" }, "Dark"),
        unbuilt("Box", { [schemeAttribute]: "light" }, [
          fixture("Mark", { color: "teal" }, "Light"),
          fixture("Mark", { color: "teal.2" }, "Shade 2"),
        ]),
        fixture("Mark", { color: "teal.6" }, "Shade 6"),
      ]),
      assert: ({ root, container }) => {
        const [dark, light, shade2, shade6] = [...root.querySelectorAll("mark")].map((each) =>
          computed(each, "background-color"),
        );
        expect(dark, "dark").toBe(painted(container, thinLayerOf(shade6 ?? "")));
        expect(light, "light in dark").toBe(shade2);
        expect(light, "the two schemes").not.toBe(dark);
      },
      status: "holds",
    },
    {
      id: "Mark.nested.color",
      says: "a Mark inside another draws its own colour and text",
      about: "prop color",
      fixture: fixture("Mark", { color: "#000080" }, [
        mark({ color: "#ffff00" }),
        mark(),
        mark({ color: "yellow.2" }),
      ]),
      assert: ({ root, container }) => {
        const [given, unset, soft] = [...root.querySelectorAll("mark")];
        if (given === undefined || unset === undefined || soft === undefined) {
          throw new Error("the inner marks are missing");
        }
        expect(textOf(root), "outer text").toBe(pickedText.white);
        expect(computed(given, "background-color"), "inner").toBe(painted(container, "#ffff00"));
        expect(textOf(given), "inner text").toBe(pickedText.black);
        expect(computed(unset, "background-color"), "inner with no color").toBe(
          computed(soft, "background-color"),
        );
      },
      status: "holds",
    },
    ...(["light", "dark"] as const).map((scheme): MarkEntry => {
      const vars = () => ({ root: { [`--mark-bg-${scheme}`]: "rgb(0, 0, 128)" } });
      return {
        id: `Mark.variables.${scheme}`,
        says: `--mark-bg-${scheme} from vars is the background in the ${scheme} scheme alone, and the text follows it`,
        about: `variable --mark-bg-${scheme}`,
        fixture: mark({ vars }),
        assert: (rendered) => {
          const { root, container, update } = rendered;
          const given = backgroundsOf(rendered);
          update({ vars: undefined });
          expect(given).toEqual({ ...backgroundsOf(rendered), [scheme]: "rgb(0, 0, 128)" });
          update({ vars });
          container.setAttribute(schemeAttribute, scheme);
          expect(textOf(root), "text").toBe(pickedText.white);
        },
        status: "holds",
      };
    }),
    {
      id: "Mark.layout.room",
      says: "the background reaches a little past the text at its start and its end but not where a line breaks, and the text keeps its place on each line",
      about: "every part",
      fixture: unbuilt("Box", { w: 60 }, [
        unbuilt("Box", {}, [mark()]),
        unbuilt("Box", {}, [fixture("Mark", {}, "two words that wrap")]),
      ]),
      assert: ({ root }) => {
        const [first, wrapped] = [...root.querySelectorAll("mark")];
        if (first === undefined || wrapped === undefined) throw new Error("the marks are missing");
        const text = document.createRange();
        text.selectNodeContents(first);
        const [box, letters] = [first.getBoundingClientRect(), text.getBoundingClientRect()];
        expect(letters.left, "the text").toBeCloseTo(root.getBoundingClientRect().left, 1);
        expect(letters.left - box.left, "before the text").toBeCloseTo(2.4, 1);
        expect(box.right - letters.right, "after the text").toBeCloseTo(2.4, 1);
        text.selectNodeContents(wrapped);
        const lines = [...text.getClientRects()].map((line) => Math.round(line.left));
        expect(new Set(lines), "the text of each line").toEqual(
          new Set([Math.round(root.getBoundingClientRect().left)]),
        );
        expect(lines.length, "lines").toBeGreaterThan(1);
        const [line, words] = [wrapped.getClientRects()[0], text.getClientRects()[0]];
        if (line === undefined || words === undefined) throw new Error("the first line is missing");
        expect(line.right, "the background where the line breaks").toBeCloseTo(words.right, 1);
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "Mark.layout.unstyled",
      says: "unstyled leaves the browser's own look of a mark, and keeps the stable class",
      about: "every part",
      fixture: mark({ unstyled: true, color: "teal" }),
      assert: ({ root, container, classOf }) => {
        const plain = document.createElement("mark");
        container.append(plain);
        expect(computed(root, "background-color"), "background").toBe(
          computed(plain, "background-color"),
        );
        expect(computed(root, "color"), "text").toBe(computed(plain, "color"));
        plain.remove();
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Mark.color.over-styles",
      says: "a background that styles gives the root wins over color",
      about: "prop color",
      fixture: unbuilt(
        "Mark",
        { color: "teal", styles: { root: { "background-color": "rgb(0, 0, 128)" } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "background-color"), "background").toBe("rgb(0, 0, 128)");
      },
      status: "holds",
    },
    {
      id: "Mark.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Mark", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
  ],
};
