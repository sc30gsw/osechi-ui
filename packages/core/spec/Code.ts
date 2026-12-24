import { expect } from "vite-plus/test";
import {
  backgroundOf,
  computed,
  computedAs,
  fixture,
  paletteNames,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["color", "block", "dir"],
  parts: ["root"],
  variables: ["--code-bg"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { olive, salmon } = testColours;

const content = "npm install";

const code = (props: Parameters<typeof fixture<"Code">>[1] = {}, text = content) =>
  fixture("Code", props, text);

const only = (root: HTMLElement): HTMLElement => {
  const child = root.firstElementChild;
  if (!(child instanceof HTMLElement)) throw new Error("The box holds no Code.");
  return child;
};

const paddingOf = (root: HTMLElement) => Number.parseFloat(computed(root, "padding-left"));

export const codeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Code",
      reference,
      fixture: (props: Props) => unbuilt("Code", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Code", (props) =>
      unbuilt("Code", { block: true, ...props }, content),
    ),
    {
      id: "Code.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: code(),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Code.block.element",
      says: "the root is an inline code with no data-block, and with block it is a pre with data-block that starts a line of its own",
      about: "prop block",
      fixture: fixture("Box", {}, [code()]),
      assert: ({ root, update }) => {
        const seen = () => {
          const rendered = only(root);
          return [
            root.childElementCount,
            rendered.localName,
            computed(rendered, "display"),
            rendered.hasAttribute("data-block"),
            rendered.textContent,
          ];
        };
        expect(seen(), "no block").toEqual([1, "code", "inline", false, content]);
        update({ block: true }, 1);
        expect(seen(), "block").toEqual([1, "pre", "block", true, content]);
        update({ block: false }, 1);
        expect(seen(), "block={false}").toEqual([1, "code", "inline", false, content]);
      },
      status: "holds",
    },
    {
      id: "Code.block.lines",
      says: "a block keeps the line breaks and the spaces of its text, and is as many lines high",
      about: "prop block",
      fixture: fixture("Box", {}, [code({ block: true, p: 0 }, "if (ready) {\n  start();\n}")]),
      assert: ({ root }) => {
        const block = only(root);
        expect(computed(block, "white-space-collapse"), "white space").toBe("preserve");
        expect(block.clientHeight / Number.parseFloat(computed(block, "line-height"))).toBeCloseTo(
          3,
          1,
        );
      },
      status: "holds",
    },
    {
      id: "Code.block.scrolls",
      says: "a block with a line wider than its parent stays as wide as the parent and scrolls inside, and takes no tabindex of its own",
      about: "prop block",
      fixture: fixture("Box", { w: 200 }, [code({ block: true }, "word ".repeat(80))]),
      assert: ({ root }) => {
        const block = only(root);
        expect(block.getBoundingClientRect().width, "width").toBe(200);
        expect(block.scrollWidth, "the width of its text").toBeGreaterThan(block.clientWidth);
        block.scrollLeft = 50;
        expect(block.scrollLeft, "after a scroll").toBe(50);
        expect(block.hasAttribute("tabindex"), "tabindex").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Code.block.look",
      says: "a block has more padding, rounder corners and higher lines than an inline code, and no margin",
      about: "prop block",
      fixture: fixture("Box", {}, [code()]),
      assert: ({ root, update }) => {
        const read = () => {
          const rendered = only(root);
          return [
            paddingOf(rendered),
            Number.parseFloat(computed(rendered, "border-top-left-radius")),
            Number.parseFloat(computed(rendered, "line-height")),
          ];
        };
        const inline = read();
        update({ block: true }, 1);
        for (const [index, length] of read().entries()) {
          expect(length, ["padding", "radius", "line height"][index]).toBeGreaterThan(
            inline[index] ?? Number.POSITIVE_INFINITY,
          );
        }
        expect(computed(only(root), "margin-top"), "margin-top").toBe("0px");
        expect(computed(only(root), "margin-bottom"), "margin-bottom").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Code.dir.left-to-right",
      says: 'the root has dir="ltr" in a right-to-left page, also when dir or attributes give another',
      about: "prop dir",
      fixture: { ...code({ block: true }), pageDir: "rtl" },
      assert: ({ root, update }) => {
        expect(root.getAttribute("dir"), "dir").toBe("ltr");
        expect(computed(root, "direction"), "direction").toBe("ltr");
        update({ dir: "rtl" });
        expect(root.getAttribute("dir"), "dir given").toBe("ltr");
        update({ dir: undefined, attributes: { root: { dir: "rtl" } } });
        expect(root.getAttribute("dir"), "attributes given").toBe("ltr");
      },
      status: "holds",
    },
    {
      id: "Code.color.value",
      says: "color is the background, in any CSS colour, on an inline code and on a block, and a blank one leaves the default",
      about: "prop color",
      fixture: fixture("Box", {}, [code()]),
      assert: ({ root, update }) => {
        const own = backgroundOf(only(root));
        expect(own, "no color").not.toBe("rgba(0, 0, 0, 0)");
        for (const block of [false, true]) {
          update({ block, color: salmon }, 1);
          expect(backgroundOf(only(root)), `a CSS colour, block ${block}`).toBe(salmon);
          update({ block, color: " " }, 1);
          expect(backgroundOf(only(root)), `a blank colour, block ${block}`).toBe(own);
        }
      },
      status: "holds",
    },
    {
      id: "Code.color.palettes",
      says: "every palette name gives a background of its own",
      about: "prop color",
      fixture: code(),
      assert: ({ root, update }) => {
        const painted = paletteNames.map((color) => {
          update({ color });
          return backgroundOf(root);
        });
        expect(new Set(painted).size, "colours").toBe(paletteNames.length);
      },
      status: "holds",
    },
    {
      id: "Code.color.theme",
      says: "color takes a palette of the theme at its primaryShade, or the shade it names, and dimmed is the colour that c takes by that name",
      about: "prop color",
      fixture: {
        ...unbuilt("Code", { color: "brand" }, content),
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
        expect(backgroundOf(root), "a palette").toBe(olive);
        update({ color: "brand.5" });
        expect(backgroundOf(root), "a shade").toBe(salmon);
        update({ color: "dimmed", c: "dimmed" });
        expect(backgroundOf(root), "dimmed").toBe(computed(root, "color"));
      },
      status: "holds",
    },
    {
      id: "Code.color.primary-shade-dark",
      says: "in the dark scheme a palette is at the primaryShade of that scheme",
      about: "prop color",
      fixture: {
        ...unbuilt("Code", { color: "brand" }, content),
        provider: {
          unbuilt: {
            defaultColorScheme: "dark",
            theme: {
              primaryShade: { light: 3, dark: 5 },
              colors: {
                brand: Array.from({ length: 10 }, (_, shade) => (shade === 5 ? olive : salmon)),
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(backgroundOf(root), "a palette").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Code.color.variable",
      says: "--code-bg holds the background, and vars gives another over color",
      about: "variable --code-bg",
      fixture: code({ color: olive }),
      assert: ({ root, update }) => {
        expect(computedAs("background-color", computed(root, "--code-bg")), "color").toBe(olive);
        update({ vars: () => ({ root: { "--code-bg": salmon } }) });
        expect(backgroundOf(root), "vars").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Code.color.text",
      says: "color leaves the colour of the text as it is, and c changes it",
      about: "prop color",
      fixture: code(),
      assert: ({ root, update }) => {
        const own = computed(root, "color");
        update({ color: "blue" });
        expect(computed(root, "color"), "with color").toBe(own);
        update({ c: salmon });
        expect(computed(root, "color"), "with c").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Code.layout.own-text",
      says: "inside larger text of another colour and font, a Code keeps its own text colour, font family and font size",
      about: "every part",
      fixture: fixture("Box", { c: salmon, ff: "serif", fz: 40 }, [code()]),
      assert: ({ root }) => {
        const rendered = only(root);
        for (const property of ["color", "font-family", "font-size"]) {
          expect(computed(rendered, property), property).not.toBe(computed(root, property));
        }
      },
      status: "holds",
    },
    {
      id: "Code.layout.theme-font",
      says: "the theme's fontFamilyMonospace is the font family of the root, and ff wins over it",
      about: "every part",
      fixture: { ...code(), provider: { props: { theme: { fontFamilyMonospace: "Courier" } } } },
      assert: ({ root, update }) => {
        expect(computed(root, "font-family"), "the theme's").toBe("Courier");
        update({ ff: "serif" });
        expect(computed(root, "font-family"), "the given").toBe("serif");
      },
      status: "holds",
    },
    {
      id: "Code.layout.border-box",
      says: "a block counts its padding and its border inside the width it is given",
      about: "every part",
      fixture: code({ block: true, w: 200, bd: "2px solid" }),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Code.layout.unstyled",
      says: "unstyled drops the background, the padding and the corners, and keeps the pre, the stable class, dir, data-block and the variable that color sets",
      about: "every part",
      fixture: code({ unstyled: true, block: true, color: olive }),
      assert: ({ root, classOf }) => {
        expect(backgroundOf(root), "background").toBe("rgba(0, 0, 0, 0)");
        expect(paddingOf(root), "padding").toBe(0);
        expect(computed(root, "border-top-left-radius"), "radius").toBe("0px");
        expect(root.localName, "element").toBe("pre");
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.getAttribute("dir"), "dir").toBe("ltr");
        expect(root.hasAttribute("data-block"), "data-block").toBe(true);
        expect(computed(root, "--code-bg"), "--code-bg").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Code.nested.own-look",
      says: "a Code inside one with a color has the background of a Code with none",
      about: "variable --code-bg",
      fixture: fixture("Box", {}, [code(), fixture("Code", { color: salmon }, [code()])]),
      assert: ({ root }) => {
        const [alone, outer] = root.children;
        const inner = outer?.firstElementChild;
        if (!(alone instanceof HTMLElement) || !(inner instanceof HTMLElement)) {
          throw new Error("The box holds no Code in a Code.");
        }
        expect(backgroundOf(inner), "the inner background").toBe(backgroundOf(alone));
      },
      status: "holds",
    },
    {
      id: "Code.style.over-own",
      says: "style wins over the root's own background, padding and corners",
      about: "every part",
      fixture: code({
        color: olive,
        style: { "background-color": salmon, "padding-left": "3px", "border-radius": "1px" },
      }),
      assert: ({ root }) => {
        expect(backgroundOf(root), "background").toBe(salmon);
        expect(paddingOf(root), "padding").toBe(3);
        expect(computed(root, "border-top-left-radius"), "radius").toBe("1px");
      },
      status: "holds",
    },
    {
      id: "Code.mod.over-block",
      says: "mod given a value for block writes it over data-block, and the root stays a pre",
      about: "prop block",
      fixture: code({ block: true, mod: { block: "from-the-mod" } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-block"), "data-block").toBe("from-the-mod");
        expect(root.localName, "element").toBe("pre");
      },
      status: "holds",
    },
  ],
};
