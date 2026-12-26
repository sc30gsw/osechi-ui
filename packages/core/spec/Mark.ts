import { expect } from "vite-plus/test";
import {
  brandShades,
  breakpointPixels,
  computed,
  fixture,
  hidden,
  painted,
  paletteNames,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  type Props,
  type Reference,
  type Rendered,
  type Scheme,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "color",
    "mod",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: ["--mark-bg-light", "--mark-bg-dark"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type MarkEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const schemeAttribute = "data-osechi-color-scheme";

const shadeIn = { light: "2", dark: "5" } as const;

const pickedText = {
  black: "color(srgb-linear 0 0 0)",
  white: "color(srgb-linear 1 1 1)",
} as const;

const mark = (props: Parameters<typeof fixture<"Mark">>[1] = {}) => fixture("Mark", props, content);

function perScheme<T>(container: HTMLElement, read: (scheme: Scheme) => T): Record<Scheme, T> {
  const readIn = (scheme: Scheme) => {
    container.setAttribute(schemeAttribute, scheme);
    return read(scheme);
  };
  return { light: readIn("light"), dark: readIn("dark") };
}

type Given = Pick<Rendered, "root" | "container" | "update">;

function backgroundsOf({ root, container }: Pick<Rendered, "root" | "container">) {
  return perScheme(container, () => computed(root, "background-color"));
}

function backgroundsWith(rendered: Given, props: Props): Record<Scheme, string> {
  rendered.update(props);
  return backgroundsOf(rendered);
}

function expectPalette(palette: string, rendered: Given, props: Props = { color: palette }): void {
  const soft = backgroundsWith(rendered, { color: `${palette}.${shadeIn.light}` }).light;
  const strong = backgroundsWith(rendered, { color: `${palette}.${shadeIn.dark}` }).dark;
  expect(soft, `${palette}, the two shades`).not.toBe(strong);
  expect(backgroundsWith(rendered, props), palette).toEqual({ light: soft, dark: strong });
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
    {
      id: "Mark.color.default",
      says: "a Mark with no color is a mark element over shade 2 of yellow in the light scheme and shade 5 in the dark",
      about: "prop color",
      fixture: mark(),
      assert: (rendered) => {
        expect(rendered.root.localName, "element").toBe("mark");
        expectPalette("yellow", rendered, { color: undefined });
      },
      status: "holds",
    },
    {
      id: "Mark.color.palette",
      says: "a palette as color gives its shade 2 in the light scheme and its shade 5 in the dark, for every palette and primary",
      about: "prop color",
      fixture: mark(),
      assert: (rendered) => {
        for (const palette of [...paletteNames, "primary"]) expectPalette(palette, rendered);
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
          dark: painted(container, brandShades[5]),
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
        fixture("Mark", { color: "teal.5" }, "Shade 5"),
      ]),
      assert: ({ root }) => {
        const [dark, light, shade2, shade5] = [...root.querySelectorAll("mark")].map((each) =>
          computed(each, "background-color"),
        );
        expect(dark, "dark").toBe(shade5);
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
      id: "Mark.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Mark", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Mark.root.others",
      says: "an attribute Mark does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Mark", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Mark.root.id",
      says: 'id="spec-mark" lands on the root',
      about: "every part",
      fixture: fixture("Mark", { id: "spec-mark" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-mark");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Mark.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Mark", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies MarkEntry;
    })(),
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
    {
      id: "Mark.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Mark", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Mark.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Mark",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            () => ({ color: salmon }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Mark.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Mark", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("inline"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Mark.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Mark", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("inline"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Mark.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Mark", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("inline");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("inline");
      },
      status: "holds",
    },
    {
      id: "Mark.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Mark", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("inline");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("inline");
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("Mark", fixture("Mark", {}, content)),
    {
      id: "Mark.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("Mark", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Mark.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("Mark", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Mark.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: unbuilt(
        "Mark",
        { styles: { root: { "font-size": "17px", "background-color": olive } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "background-color"), "styles.root over the root's own").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Mark.vars.function",
      says: "vars given a function puts the custom properties it returns for the root on the root",
      about: "every part",
      fixture: unbuilt("Mark", { vars: () => ({ root: { "--spec-mark": "3px" } }) }, content),
      assert: ({ root }) => {
        expect(computed(root, "--spec-mark"), "vars").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "Mark.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("Mark", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Mark: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "theme styles").toBe(salmon);
      },
      status: "holds",
    },
  ],
};
