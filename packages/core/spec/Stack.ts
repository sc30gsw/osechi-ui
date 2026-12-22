import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["gap", "align", "justify"],
  parts: ["root"],
  variables: ["--stack-gap", "--stack-align", "--stack-justify"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type StackEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const stack = (props: Props) => unbuilt("Stack", props, "Content");

const cells = [
  fixture("Box", { w: 40, h: 10 }, "One"),
  fixture("Box", { w: 80, h: 10 }, "Two"),
  fixture("Box", { w: 60, h: 10 }, "Three"),
];

const filled = (props: Props) => unbuilt("Stack", { w: 200, h: 100, ...props }, cells);

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

const md = 992;

const display = (root: HTMLElement) => computed(root, "display");

function boxesIn(root: HTMLElement) {
  const { left, top } = root.getBoundingClientRect();
  return [...root.children].map((child) => {
    const box = child.getBoundingClientRect();
    return { left: box.left - left, top: box.top - top, width: box.width };
  });
}

const topsOf = (root: HTMLElement) => boxesIn(root).map(({ top }) => top);

const leftsOf = (root: HTMLElement) => boxesIn(root).map(({ left }) => left);

const innersOf = (root: HTMLElement) => [...root.children] as HTMLElement[];

export const stackSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Stack", reference, fixture: stack, statuses: layoutStatuses }),
    {
      id: "Stack.root.class",
      says: "class lands on the root beside the class of its part",
      about: "every part",
      fixture: stack({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Stack.root.others",
      says: "an attribute Stack does not read, such as id, data-given or aria-label, lands on the root",
      about: "every part",
      fixture: stack({ id: "spec-stack", "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-stack");
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Stack.root.ref",
        says: "ref receives the root element, a div",
        about: "every part",
        fixture: stack({ ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
          expect(root.localName, "the root").toBe("div");
        },
        status: "holds",
      } satisfies StackEntry;
    })(),
    {
      id: "Stack.root.children",
      says: "children render inside the root, one below the other",
      about: "every part",
      fixture: filled({ gap: 0 }),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe("OneTwoThree");
        expect(topsOf(root), "the top of each child").toEqual([0, 10, 20]);
      },
      status: "holds",
    },
    {
      id: "Stack.style.object",
      says: "style given an object puts its declarations on the root, over the prop for the same property",
      about: "every part",
      fixture: stack({ align: "center", style: { color: salmon, "align-items": "baseline" } }),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
        expect(computed(root, "align-items"), "style over align").toBe("baseline");
      },
      status: "holds",
    },
    {
      id: "Stack.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: stack({
        style: [
          (theme: unknown) => ({ color: olive, "outline-color": theme === undefined ? "" : olive }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first function, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Stack.classes.object",
      says: "classes given an object puts its root class on the root",
      about: "every part",
      decision: "Q432",
      fixture: stack({ classes: { root: "spec-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("spec-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Stack.styles.object",
      says: "styles given an object puts its root declarations on the root",
      about: "every part",
      fixture: stack({ styles: { root: { "outline-color": salmon } } }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Stack.theme.functions",
      says: "a theme's classes and styles for Stack given as functions of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...stack({ "data-test": "spec" }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Stack: {
                  classes: (_theme: unknown, props: Props) => ({
                    root: `from-the-theme-${String(props["data-test"])}`,
                  }),
                  styles: (theme: unknown) => ({
                    root: { color: theme === undefined ? "" : salmon },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.classList.contains("from-the-theme-spec"), "the theme's class").toBe(true);
        expect(computed(root, "color"), "the theme's styles").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Stack.mod.forms",
      says: "mod given a string writes that data attribute, and given a record writes each key that has a value",
      about: "every part",
      fixture: stack({ mod: "test" }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-test"), "a string").toBe(true);
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Stack.visibility.breakpoints",
      says: "hiddenFrom hides the root at and above its breakpoint, visibleFrom hides it below, and the root is a flex container where it shows",
      about: "every part",
      fixture: stack({ hiddenFrom: "md" }),
      assert: async ({ root, update, atWidth }) => {
        await atWidth(md, () => expect(display(root), "hiddenFrom at md").toBe("none"));
        await atWidth(md - 1, () => expect(display(root), "hiddenFrom below md").toBe("flex"));
        update({ hiddenFrom: undefined, visibleFrom: "md" });
        await atWidth(md, () => expect(display(root), "visibleFrom at md").toBe("flex"));
        await atWidth(md - 1, () => expect(display(root), "visibleFrom below md").toBe("none"));
      },
      status: "holds",
    },
    {
      id: "Stack.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and darkHidden leaves it a flex container",
      about: "every part",
      fixture: {
        ...stack({ lightHidden: true }),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(display(root), "lightHidden").toBe("none");
        update({ lightHidden: undefined, darkHidden: true });
        expect(display(root), "darkHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Stack.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and lightHidden leaves it a flex container",
      about: "every part",
      fixture: {
        ...stack({ darkHidden: true }),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(display(root), "darkHidden").toBe("none");
        update({ darkHidden: undefined, lightHidden: true });
        expect(display(root), "lightHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Stack.style-props.root",
      says: "a style prop of each group (margin, padding, colour, font, size, border, position) sets its property on the root, display included",
      about: "every part",
      fixture: stack({}),
      assert: ({ root, update }) => {
        const props = [
          ["m", 1, "margin-top", "1px"],
          ["p", 2, "padding-top", "2px"],
          ["c", salmon, "color", salmon],
          ["bg", olive, "background-color", olive],
          ["opacity", 0.5, "opacity", "0.5"],
          ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
          ["fz", 20, "font-size", "20px"],
          ["w", 100, "width", "100px"],
          ["h", 50, "height", "50px"],
          ["bd", `3px solid ${salmon}`, "border-top-width", "3px"],
          ["pos", "relative", "position", "relative"],
          ["flex", "1 1 7px", "flex-basis", "7px"],
          ["display", "block", "display", "block"],
        ] as const;
        for (const [prop, value, property, expected] of props) {
          update({ [prop]: value });
          expect(computed(root, property), prop).toBe(expected);
          update({ [prop]: undefined });
        }
      },
      status: "holds",
    },
    {
      id: "Stack.defaults.layout",
      says: "with no props the root is a column flex container whose variables are the md step, stretch and flex-start, and it lays its children out by them",
      about: "variable --stack-gap",
      fixture: stack({}),
      assert: ({ root, update }) => {
        expect(display(root), "display").toBe("flex");
        expect(computed(root, "flex-direction"), "flex-direction").toBe("column");
        expect(computed(root, "--stack-align"), "--stack-align").toBe("stretch");
        expect(computed(root, "align-items"), "align-items").toBe("stretch");
        expect(computed(root, "--stack-justify"), "--stack-justify").toBe(
          computedAs("--stack-justify", "flex-start"),
        );
        expect(computed(root, "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-start"),
        );
        const variable = computed(root, "--stack-gap");
        const gap = computed(root, "row-gap");
        expect(gap, "the default gap").not.toBe("0px");
        update({ gap: "md" });
        expect(computed(root, "--stack-gap"), "--stack-gap against md").toBe(variable);
        expect(computed(root, "row-gap"), "row-gap against md").toBe(gap);
      },
      status: "holds",
    },
    {
      id: "Stack.defaults.seen-by-functions",
      says: 'a function given to vars reads undefined for a gap left unset, since the default is in the stylesheet, and gap="md" as given',
      about: "prop gap",
      fixture: stack({
        vars: (_theme: unknown, props: Props) => ({
          root: { "--spec-gap": props.gap === undefined ? "none" : props.gap },
        }),
      }),
      assert: ({ root, update }) => {
        expect(computed(root, "--spec-gap"), "the gap vars reads, unset").toBe("none");
        update({ gap: "md" });
        expect(computed(root, "--spec-gap"), "the gap vars reads, given").toBe("md");
      },
      status: "holds",
      decision: "Q450",
    },
    {
      id: "Stack.gap.steps",
      says: "gap given each step of the spacing scale, xs to xl, sets the gap to the spacing p takes for it, each step wider than the one before",
      about: "prop gap",
      fixture: stack({}),
      assert: ({ root, update }) => {
        const gaps = steps.map((step) => {
          update({ gap: step, p: step });
          const gap = computed(root, "row-gap");
          expect(gap, `gap ${step} against p ${step}`).toBe(computed(root, "padding-top"));
          return Number.parseFloat(gap);
        });
        expect(gaps, "xs to xl").toEqual(gaps.toSorted((a, b) => a - b));
        expect(new Set(gaps).size, "distinct steps").toBe(steps.length);
      },
      status: "holds",
    },
    {
      id: "Stack.gap.length",
      says: "gap given a length, or a number of pixels written in rem, sets --stack-gap and the space between the children",
      about: "variable --stack-gap",
      fixture: filled({ gap: "2rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--stack-gap"), "--stack-gap").toBe("2rem");
        expect(topsOf(root), "children 2rem apart").toEqual([0, 42, 84]);
        update({ gap: 8 });
        expect(computed(root, "--stack-gap"), "--stack-gap of a number").toBe("0.5rem");
        expect(topsOf(root), "children 8 pixels apart").toEqual([0, 18, 36]);
      },
      status: "holds",
    },
    {
      id: "Stack.gap.bare-number",
      says: 'gap="8" and gap="0" are pixels, as gap={8} and gap={0} are',
      about: "prop gap",
      fixture: filled({ gap: "8" }),
      assert: ({ root, update }) => {
        expect(topsOf(root), 'gap="8"').toEqual([0, 18, 36]);
        update({ gap: "0" });
        expect(topsOf(root), 'gap="0"').toEqual([0, 10, 20]);
      },
      status: "holds",
    },
    {
      id: "Stack.align.values",
      says: "align sets --stack-align and places the children across the column: left, centre, right, or stretched to the root's width",
      about: "variable --stack-align",
      fixture: filled({ align: "center" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--stack-align"), "--stack-align").toBe("center");
        expect(leftsOf(root), "center").toEqual([80, 60, 70]);
        update({ align: "flex-end" });
        expect(leftsOf(root), "flex-end").toEqual([160, 120, 140]);
        update({ align: "flex-start" });
        expect(leftsOf(root), "flex-start").toEqual([0, 0, 0]);
      },
      status: "holds",
    },
    {
      id: "Stack.align.stretch",
      says: "with no align the children take the root's whole width",
      about: "prop align",
      fixture: unbuilt("Stack", { w: 200 }, [fixture("Box", {}, "One"), fixture("Box", {}, "Two")]),
      assert: ({ root }) => {
        expect(
          boxesIn(root).map(({ width }) => width),
          "widths",
        ).toEqual([200, 200]);
      },
      status: "holds",
    },
    {
      id: "Stack.justify.values",
      says: "justify sets --stack-justify and places the children along the column: at the end, or spread over its height",
      about: "variable --stack-justify",
      fixture: filled({ gap: 0, justify: "flex-end" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--stack-justify"), "--stack-justify").toBe(
          computedAs("--stack-justify", "flex-end"),
        );
        expect(topsOf(root), "flex-end").toEqual([70, 80, 90]);
        update({ justify: "space-between" });
        expect(topsOf(root), "space-between").toEqual([0, 45, 90]);
      },
      status: "holds",
    },
    {
      id: "Stack.layout.box-sizing",
      says: "a width and a height count the root's own padding",
      about: "every part",
      fixture: stack({ w: 200, h: 100, p: 20 }),
      assert: ({ root }) => {
        const { width, height } = root.getBoundingClientRect();
        expect([width, height], "the root's width and height").toEqual([200, 100]);
      },
      status: "holds",
    },
    {
      id: "Stack.vars.layout",
      says: "a variable given through vars or style lays the children out, over the prop",
      about: "prop justify",
      fixture: filled({
        gap: 8,
        align: "center",
        vars: () => ({ root: { "--stack-gap": "20px", "--stack-justify": "flex-end" } }),
        style: { "--stack-align": "flex-end" },
      }),
      assert: ({ root }) => {
        expect(topsOf(root), "vars").toEqual([30, 60, 90]);
        expect(leftsOf(root), "style").toEqual([160, 120, 140]);
      },
      status: "holds",
    },
    {
      id: "Stack.gap.no-value",
      says: "a gap that CSS cannot use, initial, leaves the md step",
      about: "prop gap",
      fixture: stack({ gap: "initial", p: "md" }),
      assert: ({ root }) => {
        expect(computed(root, "row-gap"), "gap initial").toBe(computed(root, "padding-top"));
      },
      status: "holds",
    },
    {
      id: "Stack.nested.own-defaults",
      says: "a Stack inside another keeps its own defaults and takes none of the outer one's variables",
      about: "every part",
      fixture: unbuilt("Stack", { gap: 40, align: "center", justify: "center" }, [
        fixture("Stack", {}, "Inner"),
      ]),
      assert: ({ root }) => {
        const [inner] = innersOf(root);
        expect(computed(inner, "row-gap"), "row-gap").not.toBe("40px");
        expect(computed(inner, "align-items"), "align-items").toBe("stretch");
        expect(computed(inner, "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-start"),
        );
      },
      status: "holds",
    },
    {
      id: "Stack.nested.empty-value",
      says: 'align={null} or align="" inside another Stack gives the default, stretch, and not the outer one\'s align',
      about: "prop align",
      fixture: unbuilt("Stack", { align: "center" }, [
        unbuilt("Stack", { align: null }, "Inner"),
        unbuilt("Stack", { align: "" }, "Inner"),
      ]),
      assert: ({ root }) => {
        const [ofNull, ofEmpty] = innersOf(root);
        expect(computed(ofNull, "align-items"), "align={null}").toBe("stretch");
        expect(computed(ofEmpty, "align-items"), 'align=""').toBe("stretch");
      },
      status: "holds",
      decision: "Q451",
    },
    {
      id: "Stack.nested.inherit",
      says: 'align="inherit" and gap="inherit" inside another Stack take what the outer one\'s props gave, and the default where its vars gave the variable',
      about: "every part",
      fixture: unbuilt("Stack", { align: "center", gap: 40 }, [
        unbuilt("Stack", { align: "inherit", gap: "inherit" }, "Inner"),
      ]),
      assert: ({ root, update }) => {
        const [inner] = innersOf(root);
        expect(computed(inner, "align-items"), "align of the outer prop").toBe("center");
        expect(computed(inner, "row-gap"), "gap of the outer prop").toBe("40px");
        update({ align: undefined, vars: () => ({ root: { "--stack-align": "center" } }) });
        expect(computed(root, "align-items"), "the outer align from vars").toBe("center");
        expect(computed(inner, "align-items"), "align of the outer vars").toBe("stretch");
      },
      status: "holds",
      decision: "Q451",
    },
    {
      id: "Stack.unstyled.look",
      says: "unstyled leaves the root a block with no gap, keeps its stable class and the variables its props give, and unstyled={false} keeps the look",
      about: "every part",
      fixture: stack({ unstyled: true, gap: "2rem", align: "center" }),
      assert: ({ root, update, classOf }) => {
        expect(display(root), "display").toBe("block");
        expect(computed(root, "row-gap"), "row-gap").toBe("normal");
        expect(root.classList.contains(classOf({ part: "root" })), "stable class").toBe(true);
        expect(computed(root, "--stack-gap"), "--stack-gap").toBe("2rem");
        expect(computed(root, "--stack-align"), "--stack-align").toBe("center");
        update({ unstyled: false });
        expect(display(root), "unstyled={false}").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Stack.unstyled.drops-default-variables",
      says: "with unstyled and no props the root has none of the three variables, since their defaults are part of the look",
      about: "every part",
      fixture: stack({ unstyled: true }),
      assert: ({ root }) => {
        for (const variable of reference.variables) {
          expect(computed(root, variable), variable).toBe("");
        }
      },
      status: "holds",
      decision: "Q450",
    },
  ],
};
