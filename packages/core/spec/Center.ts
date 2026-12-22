import { expect } from "vite-plus/test";
import {
  elementRoot,
  breakpointPixels,
  computed,
  fixture,
  hidden,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import { type FunctionEntry, type FunctionSpec, linkRoot, type Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "component",
    "inline",
    "mod",
    "renderRoot",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

type CenterEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const centring = (root: HTMLElement) => [
  computed(root, "display"),
  computed(root, "align-items"),
  computed(root, "justify-content"),
];

export const centerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Center",
      reference,
      fixture: (props) => unbuilt("Center", props, content),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    {
      id: "Center.layout.centres",
      says: 'the root centres its children on both axes with display flex and no data-inline, and becomes an inline-flex with data-inline="true" when inline turns on after mount',
      about: "prop inline",
      fixture: fixture("Center", {}, content),
      assert: ({ root, update }) => {
        expect(centring(root), "no inline").toEqual(["flex", "center", "center"]);
        expect(root.hasAttribute("data-inline"), "data-inline").toBe(false);
        update({ inline: false });
        expect(centring(root), "inline={false}").toEqual(["flex", "center", "center"]);
        expect(root.hasAttribute("data-inline"), "data-inline for false").toBe(false);
        update({ inline: true });
        expect(centring(root), "inline={true}").toEqual(["inline-flex", "center", "center"]);
        expect(root.getAttribute("data-inline"), "data-inline for true").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Center.layout.inline",
      says: 'inline makes the root an inline-flex that still centres on both axes, with data-inline="true"',
      about: "prop inline",
      fixture: fixture("Center", { inline: true }, content),
      assert: ({ root }) => {
        expect(centring(root), "inline").toEqual(["inline-flex", "center", "center"]);
        expect(root.getAttribute("data-inline"), "data-inline").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Center.layout.unstyled",
      says: "unstyled drops the centring, the root then flowing as a plain block, and keeps its stable class and data-inline",
      about: "every part",
      fixture: fixture("Center", { unstyled: true, inline: true }, content),
      assert: ({ root, classOf }) => {
        expect(centring(root), "unstyled").toEqual(["block", "normal", "normal"]);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.getAttribute("data-inline"), "data-inline").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Center.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Center", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Center.root.others",
      says: "an attribute Center does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Center", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Center.root.id",
      says: 'id="spec-center" lands on the root',
      about: "every part",
      fixture: fixture("Center", { id: "spec-center" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-center");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Center.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Center", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies CenterEntry;
    })(),
    {
      id: "Center.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Center", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Center.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: fixture("Center", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Center.component.element",
      says: 'component="a" renders the root as a centring link that keeps the href it is given',
      about: "prop component",
      fixture: unbuilt("Center", { component: "a", href: "#test-link" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
        expect(centring(root), "centring").toEqual(["flex", "center", "center"]);
      },
      status: "holds",
    },
    {
      id: "Center.component.function",
      says: "component given a function renders what it returns, given the attributes and class Center puts on its root",
      about: "prop component",
      fixture: unbuilt("Center", {
        component: elementRoot("article"),
        "data-given": "given",
        inline: true,
      }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.getAttribute("data-inline"), "data-inline").toBe("true");
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Center.render-root.carries",
      says: "the root renderRoot returns carries the attributes, data-inline and the centring Center gives it",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Center",
        { renderRoot: linkRoot, inline: true, "data-given": "given" },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.getAttribute("data-inline"), "data-inline").toBe("true");
        expect(centring(root), "centring").toEqual(["inline-flex", "center", "center"]);
      },
      status: "holds",
    },
    {
      id: "Center.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Center", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Center.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Center",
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
      id: "Center.style.over-centring",
      says: "style given display block or align-items start wins over the root's centring",
      about: "prop style",
      fixture: fixture(
        "Center",
        { inline: true, style: { display: "block", "align-items": "start" } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(computed(root, "align-items"), "align-items").toBe("start");
      },
      status: "holds",
    },
    {
      id: "Center.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it, centring, below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Center", { inline: true }, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(computed(root, "display"), `${name} below ${width}px`).toBe("inline-flex"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Center.visibility.visible-from",
      says: "visibleFrom shows the root, centring, at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Center", { inline: true }, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () =>
            expect(computed(root, "display"), `${name} at ${width}px`).toBe("inline-flex"),
          );
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Center.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Center", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(computed(root, "display"), "lightHidden={false}").toBe("flex");
        update({ lightHidden: undefined, darkHidden: true });
        expect(computed(root, "display"), "darkHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Center.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Center", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(computed(root, "display"), "darkHidden={false}").toBe("flex");
        update({ darkHidden: undefined, lightHidden: true });
        expect(computed(root, "display"), "lightHidden").toBe("flex");
      },
      status: "holds",
    },
    ...stylePropEntries<typeof reference>("Center", fixture("Center", {}, content)),
    {
      id: "Center.mod.string",
      says: 'mod="test" writes data-test on the root beside data-inline',
      about: "prop mod",
      fixture: fixture("Center", { mod: "test", inline: true }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.getAttribute("data-inline"), "data-inline").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Center.mod.over-inline",
      says: "mod given a value for inline writes it over the data-inline Center writes for its own inline",
      about: "prop mod",
      fixture: fixture("Center", { inline: true, mod: { inline: "from-the-mod" } }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-inline"), "data-inline").toBe("from-the-mod");
      },
      status: "holds",
    },
    {
      id: "Center.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: fixture("Center", { mod: { test: true, test2: false } }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Center.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: unbuilt("Center", { classes: { root: "test-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Center.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's centring",
      about: "every part",
      fixture: unbuilt(
        "Center",
        { styles: { root: { "font-size": "17px", "justify-content": "end" } } },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "justify-content"), "styles.root over the centring").toBe("end");
      },
      status: "holds",
    },
    {
      id: "Center.vars.function",
      says: "vars given a function puts the custom properties it returns for the root on the root",
      about: "every part",
      fixture: unbuilt("Center", { vars: () => ({ root: { "--spec-center": "3px" } }) }, content),
      assert: ({ root }) => {
        expect(computed(root, "--spec-center"), "vars").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "Center.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...unbuilt("Center", { "data-test": salmon }, content),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Center: {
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
