import { expect } from "vite-plus/test";
import {
  breakpointPixels,
  computed,
  elementRoot,
  fixture,
  hidden,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type PropsOf,
  type Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "shadow",
    "radius",
    "withBorder",
    "component",
    "renderRoot",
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
  variables: ["--paper-radius", "--paper-shadow"],
  exports: [],
} as const satisfies Reference;

type PaperEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const paper = (props: PropsOf<"Paper"> = {}) => fixture("Paper", props, content);

function innerOf(root: HTMLElement): HTMLElement {
  const inner = root.firstElementChild;
  if (!(inner instanceof HTMLElement)) throw new Error("The root holds no element.");
  return inner;
}

const cornerOf = (root: HTMLElement) => computed(root, "border-top-left-radius");

const borderOf = (root: HTMLElement) =>
  `${computed(root, "border-top-width")} ${computed(root, "border-top-style")}`;

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

export const paperSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Paper",
      reference,
      fixture: (props) => unbuilt("Paper", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "Paper.layout.surface",
      says: "with no props the root is a rounded block with no shadow, no border and no data-with-border",
      about: "every part",
      fixture: paper(),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(computed(root, "box-shadow"), "shadow").toBe("none");
        expect(borderOf(root), "border").toBe("0px none");
        expect(Number.parseFloat(cornerOf(root)), "radius").toBeGreaterThan(0);
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Paper.layout.border-box",
      says: "the root counts its padding and its border inside the width it is given",
      about: "every part",
      fixture: paper({ w: 200, p: 12, withBorder: true }),
      assert: ({ root }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
      },
      status: "holds",
    },
    {
      id: "Paper.layout.unstyled",
      says: "unstyled drops the background, the corners, the shadow and the border, and keeps the stable class, the variables and data-with-border",
      about: "every part",
      fixture: paper({ unstyled: true, withBorder: true, shadow: "md", radius: "10px" }),
      assert: ({ root, classOf }) => {
        expect(computed(root, "background-color"), "background").toBe("rgba(0, 0, 0, 0)");
        expect(cornerOf(root), "radius").toBe("0px");
        expect(computed(root, "box-shadow"), "shadow").toBe("none");
        expect(borderOf(root), "border").toBe("0px none");
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(computed(root, "--paper-radius"), "--paper-radius").toBe("10px");
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Paper.shadow.scale",
      says: "shadow takes each key of the shadow scale, xs to xl, each drawing a shadow, and md, lg and xl each their own",
      about: "prop shadow",
      fixture: paper(),
      assert: ({ root, update }) => {
        const shadows = steps.map((shadow) => {
          update({ shadow });
          return computed(root, "box-shadow");
        });
        expect(shadows, "each step").not.toContain("none");
        expect(new Set(shadows.slice(2)).size, "distinct shadows of md, lg and xl").toBe(3);
      },
      status: "holds",
    },
    {
      id: "Paper.shadow.value",
      says: "shadow takes any box-shadow, and none, a blank and undefined draw no shadow",
      about: "variable --paper-shadow",
      fixture: paper({ shadow: `0 0 4px 0 ${salmon}` }),
      assert: ({ root, update }) => {
        expect(computed(root, "box-shadow"), "a box-shadow").toBe(`${salmon} 0px 0px 4px 0px`);
        for (const shadow of ["none", "", undefined]) {
          update({ shadow });
          expect(computed(root, "box-shadow"), `shadow for ${shadow}`).toBe("none");
        }
      },
      status: "holds",
    },
    {
      id: "Paper.radius.scale",
      says: "radius takes each key of the radius scale, xs to xl, each rounder than the one before",
      about: "prop radius",
      fixture: paper(),
      assert: ({ root, update }) => {
        const radii = steps.map((radius) => {
          update({ radius });
          return Number.parseFloat(cornerOf(root));
        });
        expect(radii[0], "xs").toBeGreaterThan(0);
        expect(new Set(radii).size, "distinct radii").toBe(radii.length);
        expect(
          radii.toSorted((one, other) => one - other),
          "radii in the order of the scale",
        ).toEqual(radii);
      },
      status: "holds",
    },
    {
      id: "Paper.radius.value",
      says: "radius takes a number as pixels, 0 included, a length, and one length for each corner",
      about: "variable --paper-radius",
      fixture: paper({ radius: 12 }),
      assert: ({ root, update }) => {
        expect(cornerOf(root), "a number").toBe("12px");
        update({ radius: 0 });
        expect(cornerOf(root), "0").toBe("0px");
        update({ radius: "10px" });
        expect(cornerOf(root), "a length").toBe("10px");
        update({ radius: "0 0 1rem 1rem" });
        expect(cornerOf(root), "the first of four").toBe("0px");
        expect(computed(root, "border-bottom-right-radius"), "the third of four").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "Paper.radius.theme-default",
      says: "with no radius the corners take the theme's defaultRadius, and a radius given wins over it",
      about: "prop radius",
      fixture: { ...paper(), provider: { props: { theme: { defaultRadius: "3px" } } } },
      assert: ({ root, update }) => {
        expect(cornerOf(root), "the theme's").toBe("3px");
        update({ radius: "10px" });
        expect(cornerOf(root), "the given").toBe("10px");
      },
      status: "holds",
    },
    {
      id: "Paper.border.with-border",
      says: "withBorder writes data-with-border and draws a border of one pixel, and turning it off takes both back",
      about: "prop withBorder",
      fixture: paper({ withBorder: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        expect(borderOf(root), "border").toBe("1px solid");
        update({ withBorder: false });
        expect(root.hasAttribute("data-with-border"), "data-with-border for false").toBe(false);
        expect(borderOf(root), "border for false").toBe("0px none");
      },
      status: "holds",
    },
    {
      id: "Paper.border.native-button",
      says: "a Paper rendered as a button draws no border of the browser's own",
      about: "prop withBorder",
      fixture: unbuilt("Paper", { component: "button" }, content),
      assert: ({ root }) => {
        expect(borderOf(root), "border").toBe("0px none");
      },
      status: "holds",
    },
    {
      id: "Paper.layout.native-control-font",
      says: "a Paper rendered as a button, input, select or textarea takes the font of the text around it",
      about: "prop component",
      fixture: unbuilt(
        "Box",
        { ff: "monospace", fz: 21, fw: 700 },
        ["button", "input", "select", "textarea"].map((component) =>
          unbuilt("Paper", { component, "aria-label": component }),
        ),
      ),
      assert: ({ root }) => {
        expect(root.children.length, "controls").toBe(4);
        for (const control of root.children) {
          for (const property of ["font-family", "font-size", "font-weight"]) {
            expect(computed(control, property), `${property} of ${control.localName}`).toBe(
              computed(root, property),
            );
          }
        }
      },
      status: "holds",
    },
    {
      id: "Paper.layout.element-font",
      says: "a Paper rendered as a pre or an h2 keeps the font the browser gives that element",
      about: "prop component",
      fixture: unbuilt("Box", { ff: "serif", fz: 20 }, [
        unbuilt("Paper", { component: "pre" }, content),
        unbuilt("Paper", { component: "h2" }, content),
      ]),
      assert: ({ root }) => {
        const [pre, heading] = root.children;
        expect(computed(pre, "font-family"), "font-family of the pre").toBe("monospace");
        expect(computed(heading, "font-weight"), "font-weight of the h2").toBe("700");
        expect(computed(heading, "font-size"), "font-size of the h2").toBe("30px");
      },
      status: "holds",
    },
    {
      id: "Paper.focus.ring",
      says: "a Paper that takes focus from the keyboard shows the focus ring, and none without focus",
      about: "every part",
      fixture: unbuilt("Paper", { component: "a", href: "#test-link" }, content),
      assert: ({ root }) => {
        expect(computed(root, "outline-style"), "no focus").toBe("none");
        root.focus({ focusVisible: true });
        expect(computed(root, "outline-style"), "focus").toBe("solid");
      },
      status: "holds",
    },
    {
      id: "Paper.nested.own-look",
      says: "a Paper inside one with a shadow, a radius and a border starts from its own defaults",
      about: "every part",
      fixture: fixture("Paper", { shadow: "md", radius: 0, withBorder: true }, [paper()]),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(computed(inner, "box-shadow"), "inner shadow").toBe("none");
        expect(Number.parseFloat(cornerOf(inner)), "inner radius").toBeGreaterThan(0);
        expect(borderOf(inner), "inner border").toBe("0px none");
      },
      status: "holds",
    },
    {
      id: "Paper.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Paper", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Paper.root.others",
      says: "an attribute Paper does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Paper", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Paper.root.id",
      says: 'id="spec-paper" lands on the root',
      about: "every part",
      fixture: fixture("Paper", { id: "spec-paper" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-paper");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Paper.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Paper", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies PaperEntry;
    })(),
    {
      id: "Paper.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Paper", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Paper.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: fixture("Paper", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Paper.component.element",
      says: 'component="a" renders the root as a bordered link that keeps the href it is given and is not underlined',
      about: "prop component",
      fixture: unbuilt("Paper", { component: "a", href: "#test-link", withBorder: true }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(borderOf(root), "border").toBe("1px solid");
        expect(computed(root, "text-decoration-line"), "text-decoration-line").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Paper.component.function",
      says: "component given a function renders what it returns, given the attributes and class Paper puts on its root",
      about: "prop component",
      fixture: unbuilt("Paper", {
        component: elementRoot("article"),
        "data-given": "given",
        withBorder: true,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Paper.render-root.carries",
      says: "the root renderRoot returns carries the attributes, data-with-border and the border Paper gives it",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Paper",
        { renderRoot: linkRoot, withBorder: true, "data-given": "given" },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
        expect(borderOf(root), "border").toBe("1px solid");
      },
      status: "holds",
    },
    {
      id: "Paper.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Paper", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Paper.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Paper",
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
      id: "Paper.style.over-own",
      says: "style wins over the root's own background, shadow and corners",
      about: "prop style",
      fixture: paper({
        shadow: "md",
        style: { "background-color": olive, "box-shadow": "none", "border-radius": "3px" },
      }),
      assert: ({ root }) => {
        expect(computed(root, "background-color"), "background").toBe(olive);
        expect(computed(root, "box-shadow"), "shadow").toBe("none");
        expect(cornerOf(root), "radius").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "Paper.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Paper", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("block"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Paper.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Paper", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("block"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Paper.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Paper", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("block");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Paper.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Paper", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("block");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("block");
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("Paper", paper()),
    {
      id: "Paper.mod.string",
      says: 'mod="test" writes data-test on the root beside data-with-border',
      about: "prop mod",
      fixture: fixture("Paper", { mod: "test", withBorder: true }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Paper.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("Paper", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Paper.mod.over-with-border",
      says: "mod given a value for withBorder writes it over the data-with-border Paper writes for its own withBorder",
      about: "prop mod",
      fixture: fixture("Paper", { withBorder: true, mod: { withBorder: "from-the-mod" } }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-with-border"), "data-with-border").toBe("from-the-mod");
      },
      status: "holds",
    },
    {
      id: "Paper.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("Paper", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Paper.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: unbuilt(
        "Paper",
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
      id: "Paper.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("Paper", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Paper: {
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
