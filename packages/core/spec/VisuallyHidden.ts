import { expect } from "vite-plus/test";
import {
  breakpointPixels,
  computed,
  fixture,
  hidden,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import { type FunctionEntry, type FunctionSpec, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: ["mod", "class", "style", "ref", "hiddenFrom", "visibleFrom", "lightHidden", "darkHidden"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type VisuallyHiddenEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const footprint = (root: HTMLElement) => {
  const { width, height } = root.getBoundingClientRect();
  return {
    width,
    height,
    position: computed(root, "position"),
    overflow: computed(root, "overflow"),
  };
};

const outOfSight = { width: 1, height: 1, position: "absolute", overflow: "hidden" };

export const visuallyHiddenSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "VisuallyHidden",
      reference,
      fixture: (props) => unbuilt("VisuallyHidden", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "VisuallyHidden.layout.out-of-sight",
      says: "the root is a span one pixel wide and high, clipped and out of the flow, however long its text is, and an element beside it keeps the size it has alone",
      about: "every part",
      fixture: unbuilt("Box", { display: "inline-flex", h: 20 }, [
        unbuilt("Box", { w: 40 }),
        unbuilt("VisuallyHidden", { "data-label": "" }, content.repeat(40)),
      ]),
      assert: ({ root, container }) => {
        const label = container.querySelector<HTMLElement>("[data-label]");
        if (label === null) throw new Error("the fixture renders no VisuallyHidden");
        expect(label.localName, "element").toBe("span");
        expect(footprint(label), "footprint").toEqual(outOfSight);
        expect(computed(label, "clip"), "clip").toBe("rect(0px, 0px, 0px, 0px)");
        expect(computed(label, "margin-top"), "margin-top").toBe("-1px");
        expect(computed(label, "white-space"), "white-space").toBe("nowrap");
        expect(root.getBoundingClientRect().width, "the element around it").toBe(40);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.layout.unstyled",
      says: "unstyled shows the text in the flow, and keeps the stable class",
      about: "every part",
      fixture: fixture("VisuallyHidden", { unstyled: true }, content),
      assert: ({ root, classOf }) => {
        expect(computed(root, "position"), "position").toBe("static");
        expect(root.getBoundingClientRect().width, "width").toBeGreaterThan(1);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("VisuallyHidden", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.root.others",
      says: "an attribute VisuallyHidden does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("VisuallyHidden", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.root.id",
      says: 'id="spec-visually-hidden" lands on the root',
      about: "every part",
      fixture: fixture("VisuallyHidden", { id: "spec-visually-hidden" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-visually-hidden");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "VisuallyHidden.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt(
          "VisuallyHidden",
          { ref: (element: unknown) => (given = element) },
          content,
        ),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies VisuallyHiddenEntry;
    })(),
    {
      id: "VisuallyHidden.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("VisuallyHidden", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("VisuallyHidden", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "VisuallyHidden",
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
      id: "VisuallyHidden.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("VisuallyHidden", {}, content),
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
      id: "VisuallyHidden.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("VisuallyHidden", {}, content),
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
      id: "VisuallyHidden.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("VisuallyHidden", { lightHidden: true }, content),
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
      id: "VisuallyHidden.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("VisuallyHidden", { darkHidden: true }, content),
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
    ...stylePropEntries<typeof reference>("VisuallyHidden", fixture("VisuallyHidden", {}, content)),
    {
      id: "VisuallyHidden.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("VisuallyHidden", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("VisuallyHidden", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: unbuilt(
        "VisuallyHidden",
        { styles: { root: { "font-size": "17px", "white-space": "normal" } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "white-space"), "styles.root over the root's own").toBe("normal");
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.vars.function",
      says: "vars given a function puts the custom properties it returns for the root on the root",
      about: "every part",
      fixture: unbuilt(
        "VisuallyHidden",
        { vars: () => ({ root: { "--spec-visually-hidden": "3px" } }) },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "--spec-visually-hidden"), "vars").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "VisuallyHidden.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("VisuallyHidden", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                VisuallyHidden: {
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
