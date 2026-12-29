import { expect } from "vite-plus/test";
import {
  computed,
  elementRoot,
  fixture,
  innerOf,
  testColours,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import { type FunctionSpec, linkRoot, type PropsOf, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["shadow", "radius", "withBorder", "component", "renderRoot", "mod", "style"],
  parts: ["root"],
  variables: ["--paper-radius", "--paper-shadow"],
  exports: [],
} as const satisfies Reference;

const content = "Content";

const { salmon, olive } = testColours;

const paper = (props: PropsOf<"Paper"> = {}) => fixture("Paper", props, content);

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
        expect(computed(root, "--paper-radius"), "--paper-radius").toBe(pixelsInRem(10));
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
      says: "a Paper rendered as a button, input, select or textarea, disabled or not, takes the font of the text around it",
      about: "prop component",
      fixture: unbuilt(
        "Box",
        { ff: "monospace", fz: 21, fw: 700 },
        ["button", "input", "select", "textarea"].flatMap((component) =>
          [false, true].map((disabled) =>
            unbuilt("Paper", { component, disabled, "aria-label": component }),
          ),
        ),
      ),
      assert: ({ root }) => {
        expect(root.children.length, "controls").toBe(8);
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
      says: "a Paper inside one with a shadow, a radius, a border and a text colour starts from its own defaults",
      about: "every part",
      fixture: fixture("Paper", { shadow: "md", radius: 0, withBorder: true, c: salmon }, [
        paper(),
      ]),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(computed(root, "color"), "outer text colour").toBe(salmon);
        expect(computed(inner, "color"), "inner text colour").not.toBe(salmon);
        expect(computed(inner, "box-shadow"), "inner shadow").toBe("none");
        expect(Number.parseFloat(cornerOf(inner)), "inner radius").toBeGreaterThan(0);
        expect(borderOf(inner), "inner border").toBe("0px none");
      },
      status: "holds",
    },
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
    ...rootPromises<typeof reference>("Paper", (props) => unbuilt("Paper", props, content)),
    {
      id: "Paper.mod.over-with-border",
      says: "mod given a value for withBorder writes it over the data-with-border Paper writes for its own withBorder, and a mod that names another attribute leaves data-with-border as it is",
      about: "prop mod",
      fixture: paper({ withBorder: true, mod: "test" }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.getAttribute("data-with-border"), "data-with-border beside it").toBe("");
        update({ mod: { withBorder: "from-the-mod" } });
        expect(root.getAttribute("data-with-border"), "data-with-border").toBe("from-the-mod");
      },
      status: "holds",
    },
  ],
};
