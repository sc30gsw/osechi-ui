import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "size",
    "fluid",
    "strategy",
    "class",
    "style",
    "ref",
    "mod",
    "classes",
    "styles",
    "unstyled",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: ["--container-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type ContainerEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const pixels = (rem: number) => `${rem * 16}px`;

const steps = [
  ["xs", pixels(33.75)],
  ["sm", pixels(45)],
  ["md", pixels(60)],
  ["lg", pixels(71.25)],
  ["xl", pixels(82.5)],
] as const;

const md = 992;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

const inlineSides = (root: HTMLElement, property: "margin" | "padding") => [
  computed(root, `${property}-left`),
  computed(root, `${property}-right`),
];

const stylePropTable = [
  ["m", 1, "margin-top", "1px"],
  ["mx", 2, "margin-left", "2px"],
  ["my", 3, "margin-bottom", "3px"],
  ["mt", 4, "margin-top", "4px"],
  ["mb", 5, "margin-bottom", "5px"],
  ["ml", 6, "margin-left", "6px"],
  ["mr", 7, "margin-right", "7px"],
  ["ms", 8, "margin-left", "8px"],
  ["me", 9, "margin-right", "9px"],
  ["mis", 10, "margin-left", "10px"],
  ["mie", 11, "margin-right", "11px"],
  ["p", 1, "padding-top", "1px"],
  ["px", 2, "padding-left", "2px"],
  ["py", 3, "padding-bottom", "3px"],
  ["pt", 4, "padding-top", "4px"],
  ["pb", 5, "padding-bottom", "5px"],
  ["pl", 6, "padding-left", "6px"],
  ["pr", 7, "padding-right", "7px"],
  ["ps", 8, "padding-left", "8px"],
  ["pe", 9, "padding-right", "9px"],
  ["pis", 10, "padding-left", "10px"],
  ["pie", 11, "padding-right", "11px"],
  ["c", salmon, "color", salmon],
  ["bg", olive, "background-color", olive],
  ["opacity", 0.5, "opacity", "0.5"],
  ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
  ["fz", 13, "font-size", "13px"],
  ["fw", 700, "font-weight", "700"],
  ["lts", 3, "letter-spacing", "3px"],
  ["ta", "center", "text-align", "center"],
  ["lh", "21px", "line-height", "21px"],
  ["fs", "italic", "font-style", "italic"],
  ["tt", "uppercase", "text-transform", "uppercase"],
  ["td", "underline", "text-decoration-line", "underline"],
  ["w", 111, "width", "111px"],
  ["miw", 12, "min-width", "12px"],
  ["maw", 13, "max-width", "13px"],
  ["h", 14, "height", "14px"],
  ["mih", 15, "min-height", "15px"],
  ["mah", 16, "max-height", "16px"],
  ["bd", `2px solid ${salmon}`, "border-top-width", "2px"],
  ["bdrs", 7, "border-top-left-radius", "7px"],
  ["bgsz", "10px 20px", "background-size", "10px 20px"],
  ["bgp", "30px 40px", "background-position", "30px 40px"],
  ["bgr", "no-repeat", "background-repeat", "no-repeat"],
  ["bga", "fixed", "background-attachment", "fixed"],
  ["pos", "relative", "position", "relative"],
  ["top", 1, "top", "1px"],
  ["left", 2, "left", "2px"],
  ["bottom", 3, "bottom", "3px"],
  ["right", 4, "right", "4px"],
  ["inset", 5, "left", "5px"],
  ["display", "flex", "display", "flex"],
  ["flex", "1 1 7px", "flex-basis", "7px"],
] as const;

const gridChildren = [
  unbuilt("Box", { "data-testid": "plain" }, "In the middle"),
  unbuilt("Box", { "data-breakout": true, "data-testid": "breakout" }, [
    unbuilt("Box", { "data-container": true, "data-testid": "inner" }, "Kept at the size"),
  ]),
];

const byTestId = (container: HTMLElement, id: string) => {
  const found = container.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (found === null) throw new Error(`no element has data-testid="${id}"`);
  return found;
};

const shared = sharedSuite({
  component: "Container",
  reference,
  fixture: (props) => unbuilt("Container", props, content),
  statuses: layoutStatuses,
});

export const containerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      id: "Container.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Container", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Container.root.others",
      says: "an attribute Container does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Container", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Container.root.id",
      says: 'id="spec-container" lands on the root',
      about: "every part",
      fixture: fixture("Container", { id: "spec-container" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-container");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Container.root.ref",
        says: "ref receives the root element, a div",
        about: "prop ref",
        fixture: unbuilt("Container", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
          expect(root.localName, "the root").toBe("div");
        },
        status: "holds",
      } satisfies ContainerEntry;
    })(),
    {
      id: "Container.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Container", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Container.style.object",
      says: "style given an object puts its declarations on the root, over the root's own max-width",
      about: "prop style",
      fixture: fixture("Container", { style: { color: salmon, "max-width": "123px" } }, content),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
        expect(computed(root, "max-width"), "style over the root's max-width").toBe("123px");
      },
      status: "holds",
    },
    {
      id: "Container.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Container",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            (theme: unknown) => ({
              color: salmon,
              "background-color": theme === undefined ? "" : salmon,
            }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        expect(computed(root, "border-top-color"), "the first function, given the theme").toBe(
          olive,
        );
        expect(computed(root, "background-color"), "the second function, given the theme").toBe(
          salmon,
        );
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Container.classes.object",
      says: "classes given an object puts its root class on the root",
      about: "prop classes",
      fixture: fixture("Container", { classes: { root: "spec-root-class" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("spec-root-class"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Container.styles.object",
      says: "styles given an object puts its root declarations on the root",
      about: "prop styles",
      fixture: fixture("Container", { styles: { root: { "outline-color": salmon } } }, content),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Container.theme.class-prefix",
      says: 'a provider given classNamesPrefix="spec" puts spec-Container-root on the root',
      about: "every part",
      fixture: {
        ...fixture("Container", {}, content),
        provider: { unbuilt: { classNamesPrefix: "spec" } },
      },
      assert: ({ root }) => {
        expect(root.classList.contains("spec-Container-root"), "the prefixed class").toBe(true);
      },
      status: { until: "step 14", fails: "the prefixed class: expected false to be true" },
    },
    {
      id: "Container.mod.string-and-record",
      says: 'mod="test" writes data-test, and mod given a record writes each key that has a value',
      about: "prop mod",
      fixture: fixture("Container", { mod: "test" }, content),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-test"), "mod's string").toBe(true);
        update({ mod: { "data-a": "x", off: false } });
        expect(root.getAttribute("data-a"), "mod's record").toBe("x");
        expect(root.hasAttribute("data-off"), "mod's false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Container.visibility.hidden-from",
      says: 'hiddenFrom="md" hides the root at the md breakpoint and shows it below',
      about: "prop hiddenFrom",
      fixture: fixture("Container", { hiddenFrom: "md" }, content),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(hidden(root), "at md").toBe(true));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Container.visibility.visible-from",
      says: 'visibleFrom="md" shows the root at the md breakpoint and hides it below',
      about: "prop visibleFrom",
      fixture: fixture("Container", { visibleFrom: "md" }, content),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(hidden(root), "at md").toBe(false));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(true));
      },
      status: "holds",
    },
    {
      id: "Container.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root and lightHidden={false} shows it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Container", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(hidden(root), "lightHidden={false}").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Container.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root and darkHidden={false} shows it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Container", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(hidden(root), "darkHidden={false}").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Container.style-props.on-root",
      says: `each style prop, ${stylePropTable.map(([prop]) => prop).join(", ")}, sets its property on the root over the root's own, and the property takes back its value when the prop is taken away`,
      about: "every part",
      fixture: fixture("Container", {}, content),
      assert: ({ root, update }) => {
        for (const [prop, value, property, expected] of stylePropTable) {
          const baseline = computed(root, property);
          update({ [prop]: value });
          expect(computed(root, property), prop).toBe(expected);
          update({ [prop]: undefined });
          expect(computed(root, property), `${prop} taken away`).toBe(baseline);
        }
      },
      status: "holds",
    },
    {
      id: "Container.style-props.over-grid",
      says: "under strategy=\"grid\", px, maw and display set the root's padding, max-width and display over the grid's own",
      about: "every part",
      fixture: fixture(
        "Container",
        { strategy: "grid", px: 5, maw: 300, display: "flex" },
        content,
      ),
      assert: ({ root }) => {
        expect(inlineSides(root, "padding"), "px").toEqual(["5px", "5px"]);
        expect(computed(root, "max-width"), "maw").toBe("300px");
        expect(computed(root, "display"), "display").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Container.size.default",
      says: "with no size the root's max-width is the md step and --container-size holds it, 60rem",
      about: "variable --container-size",
      fixture: fixture("Container", {}, content),
      assert: ({ root }) => {
        expect(computed(root, "max-width"), "max-width").toBe(pixels(60));
        expect(computed(root, "--container-size"), "--container-size").toBe("60rem");
      },
      status: "holds",
    },
    {
      id: "Container.size.scale",
      says: "size given each of xs to xl makes that step of the container-size scale the root's max-width",
      about: "prop size",
      fixture: fixture("Container", {}, content),
      assert: ({ root, update }) => {
        for (const [step, width] of steps) {
          update({ size: step });
          expect(computed(root, "max-width"), step).toBe(width);
        }
      },
      status: "holds",
    },
    {
      id: "Container.size.number",
      says: "size given a number of pixels makes it the root's max-width, written in rem in --container-size",
      about: "prop size",
      fixture: fixture("Container", { size: 200 }, content),
      assert: ({ root }) => {
        expect(computed(root, "max-width"), "max-width").toBe("200px");
        expect(computed(root, "--container-size"), "--container-size").toBe("12.5rem");
      },
      status: "holds",
    },
    {
      id: "Container.size.length",
      says: "size given a CSS length makes it the root's max-width as it is",
      about: "prop size",
      fixture: fixture("Container", { size: "12.5rem" }, content),
      assert: ({ root, update }) => {
        expect(computed(root, "max-width"), "rem").toBe("200px");
        update({ size: "150px" });
        expect(computed(root, "max-width"), "px").toBe("150px");
      },
      status: "holds",
    },
    {
      id: "Container.fluid.block",
      says: 'fluid writes data-fluid="true" and takes the whole width of the parent, whatever size says',
      about: "prop fluid",
      fixture: fixture("Container", { fluid: true, size: "xs" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-fluid"), "data-fluid").toBe("true");
        expect(computed(root, "max-width"), "max-width").toBe("100%");
        expect(root.getBoundingClientRect().width, "width").toBe(
          root.parentElement?.getBoundingClientRect().width,
        );
      },
      status: "holds",
    },
    {
      id: "Container.fluid.off",
      says: "fluid={false} writes no data-fluid and keeps the size as the root's max-width",
      about: "prop fluid",
      fixture: fixture("Container", { fluid: false, size: 200 }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-fluid"), "data-fluid").toBe(false);
        expect(computed(root, "max-width"), "max-width").toBe("200px");
      },
      status: "holds",
    },
    {
      id: "Container.fluid.grid",
      says: 'fluid under strategy="grid" leaves size out, so the middle column keeps the md step',
      about: "prop fluid",
      fixture: fixture("Container", { fluid: true, strategy: "grid", size: "xs" }, [
        unbuilt("Box", {}, "In the middle"),
      ]),
      assert: async ({ root, atWidth }) => {
        await atWidth(1400, () => {
          expect(root.getAttribute("data-fluid"), "data-fluid").toBe("true");
          expect(root.firstElementChild?.getBoundingClientRect().width, "middle column").toBe(
            60 * 16,
          );
        });
      },
      status: "holds",
    },
    {
      id: "Container.strategy.default",
      says: 'with no strategy the root has data-strategy="block"',
      about: "prop strategy",
      fixture: fixture("Container", {}, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Container.strategy.block",
      says: 'strategy="block" caps the root at size, centres it with auto inline margins and pads its sides with the md spacing',
      about: "prop strategy",
      fixture: fixture("Container", { strategy: "block", size: 200 }, content),
      assert: ({ root }) => {
        const [left, right] = inlineSides(root, "margin");
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("block");
        expect(root.getBoundingClientRect().width, "width").toBe(200);
        expect(left, "centred").toBe(right);
        expect(left, "a margin on each side").not.toBe("0px");
        expect(inlineSides(root, "padding"), "padding").toEqual(["16px", "16px"]);
        expect(computed(root, "display"), "display").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Container.strategy.grid",
      says: 'strategy="grid" writes data-strategy="grid" and lays the root out as three columns, the middle one min(100%, size) wide, with no side padding, each child in the middle column',
      about: "prop strategy",
      fixture: fixture("Container", { strategy: "grid", size: 200 }, gridChildren),
      assert: ({ root, container }) => {
        const width = root.getBoundingClientRect().width;
        const side = `${(width - 200) / 2}px`;
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("grid");
        expect(computed(root, "display"), "display").toBe("grid");
        expect(computed(root, "grid-template-columns"), "columns").toBe(`${side} 200px ${side}`);
        expect(inlineSides(root, "padding"), "padding").toEqual(["0px", "0px"]);
        expect(computed(root, "max-width"), "max-width").toBe("none");
        expect(computed(byTestId(container, "plain"), "grid-column-start"), "a child").toBe("2");
      },
      status: "holds",
    },
    {
      id: "Container.strategy.grid-cap",
      says: 'under strategy="grid" a size wider than the root leaves the middle column as wide as the root, so nothing overflows',
      about: "prop strategy",
      fixture: fixture("Container", { strategy: "grid", size: 600 }, gridChildren),
      assert: ({ root, container }) => {
        const { width } = root.getBoundingClientRect();
        expect(width, "a root narrower than size").toBeLessThan(600);
        expect(byTestId(container, "plain").getBoundingClientRect().width, "middle column").toBe(
          width,
        );
      },
      status: "holds",
    },
    {
      id: "Container.strategy.breakout",
      says: 'under strategy="grid" a child with data-breakout spans every column, and a child of it with data-container is centred at size',
      about: "prop strategy",
      fixture: fixture("Container", { strategy: "grid", size: 200 }, gridChildren),
      assert: ({ root, container }) => {
        const breakout = byTestId(container, "breakout");
        const inner = byTestId(container, "inner").getBoundingClientRect();
        const outer = breakout.getBoundingClientRect();
        expect(outer.width, "breakout width").toBe(root.getBoundingClientRect().width);
        expect(inner.width, "data-container width").toBe(200);
        expect(inner.left - outer.left, "data-container centred").toBe(outer.right - inner.right);
      },
      status: "holds",
    },
    {
      id: "Container.unstyled.drops-look",
      says: "unstyled drops the root's max-width, padding, auto margins and grid, and keeps data-strategy",
      about: "prop unstyled",
      fixture: fixture("Container", { unstyled: true, size: 200, w: 200 }, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("block");
        expect(computed(root, "max-width"), "max-width").toBe("none");
        expect(inlineSides(root, "padding"), "padding").toEqual(["0px", "0px"]);
        expect(inlineSides(root, "margin"), "margin").toEqual(["0px", "0px"]);
        update({ strategy: "grid" });
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("grid");
        expect(computed(root, "display"), "display").toBe("block");
      },
      status: "holds",
    },
  ],
};
