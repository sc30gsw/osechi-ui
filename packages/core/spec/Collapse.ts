import { expect, vi } from "vite-plus/test";
import { atRest, computed, drawnUntil, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
} from "#/spec/format.ts";
import { expectStyleProps, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "expanded",
    "orientation",
    "transitionDuration",
    "transitionTimingFunction",
    "animateOpacity",
    "keepMounted",
    "keepMountedMode",
    "onTransitionStart",
    "onTransitionEnd",
    "children",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type CollapseEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const breakpointPixels = { md: 992 } as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

const given = (props: Props) => unbuilt("Collapse", { expanded: true, ...props }, content);

const collapse = (props: Partial<PropsOf<"Collapse">> = {}) =>
  fixture("Collapse", { expanded: true, ...props }, content);

const unstyledCollapses: readonly (readonly [string, string, (props: Props) => Fixture])[] = [
  ["on Collapse", "prop", (props) => given({ unstyled: true, ...props })],
  [
    "in the theme",
    "theme",
    (props) => ({
      ...given(props),
      provider: {
        unbuilt: { theme: { components: { Collapse: { defaultProps: { unstyled: true } } } } },
      },
    }),
  ],
];

const calls: string[] = [];

function handled() {
  return {
    expanded: true,
    transitionDuration: 50,
    onTransitionStart: () => calls.push("start"),
    onTransitionEnd: () => calls.push("end"),
  };
}

const shared = sharedSuite({
  component: "Collapse",
  reference,
  fixture: given,
  statuses: {
    parts: "holds",
    mod: "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    "static classes": "foundations 19",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

export const collapseSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      id: "Collapse.content.expanded",
      says: "an expanded Collapse shows its content",
      about: "prop expanded",
      fixture: collapse(),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe(content);
        expect(root.checkVisibility(), "shown").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Collapse.keep-mounted.default",
      says: "a Collapse given expanded={false} keeps its content in the document, hidden",
      about: "prop keepMounted",
      fixture: collapse({ expanded: false }),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe(content);
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Collapse.keep-mounted.removed",
      says: "a collapsed Collapse given keepMounted={false} renders no content",
      about: "prop keepMounted",
      fixture: collapse({ expanded: false, keepMounted: false }),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe("");
      },
      status: "holds",
    },
    {
      id: "Collapse.keep-mounted.display-none",
      says: 'a collapsed Collapse given keepMountedMode="display-none" writes display: none in its style',
      about: "prop keepMountedMode",
      fixture: collapse({
        expanded: false,
        transitionDuration: 0,
        keepMountedMode: "display-none",
      }),
      assert: ({ root }) => {
        expect(root.style.display, "the inline display").toBe("none");
        expect(root.textContent, "the content").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Collapse.keep-mounted.activity",
      says: 'keepMountedMode="activity" hides collapsed content by its hidden attribute, with no inline display',
      about: "prop keepMountedMode",
      fixture: collapse({ expanded: false }),
      assert: ({ root }) => {
        expect(root.hasAttribute("hidden"), "the hidden attribute").toBe(true);
        expect(root.style.display, "the inline display").toBe("");
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.zero-style",
      says: "an expanded Collapse given transitionDuration={0} keeps the consumer's style",
      about: "prop transitionDuration",
      fixture: collapse({ transitionDuration: 0, style: { "background-color": "red" } }),
      assert: ({ root }) => {
        expect(computed(root, "background-color"), "the background").toBe("rgb(255, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.length",
      says: "transitionDuration is the length of the transition in milliseconds",
      about: "prop transitionDuration",
      fixture: collapse({ transitionDuration: 400 }),
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "the duration").toBe("0.4s");
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.invalid",
      says: "a negative or non-finite transitionDuration writes nothing and keeps 200ms",
      about: "prop transitionDuration",
      fixture: unbuilt("Collapse", { expanded: true, transitionDuration: -1 }, content),
      assert: ({ root, update }) => {
        expect(computed(root, "transition-duration"), "a negative duration").toBe("0.2s");
        update({ transitionDuration: Number.NaN });
        expect(computed(root, "transition-duration"), "NaN").toBe("0.2s");
        update({ transitionDuration: Number.POSITIVE_INFINITY });
        expect(computed(root, "transition-duration"), "Infinity").toBe("0.2s");
      },
      status: "holds",
    },
    {
      id: "Collapse.timing-function.given",
      says: "transitionTimingFunction is the timing function of the transition",
      about: "prop transitionTimingFunction",
      fixture: collapse({ transitionTimingFunction: "linear" }),
      assert: ({ root }) => {
        expect(computed(root, "transition-timing-function"), "the timing function").toBe("linear");
      },
      status: "holds",
    },
    {
      id: "Collapse.orientation.property",
      says: 'orientation="horizontal" transitions the width, and the default the height',
      about: "prop orientation",
      fixture: collapse({ orientation: "horizontal" }),
      assert: ({ root, update }) => {
        expect(computed(root, "transition-property"), "horizontal").toBe("width, opacity");
        update({ orientation: "vertical" });
        expect(computed(root, "transition-property"), "vertical").toBe("height, opacity");
      },
      status: "holds",
    },
    {
      id: "Collapse.opacity.fixed",
      says: "animateOpacity={false} transitions the size alone",
      about: "prop animateOpacity",
      fixture: collapse({ animateOpacity: false }),
      assert: ({ root }) => {
        expect(computed(root, "transition-property"), "the properties").toBe("height");
      },
      status: "holds",
    },
    {
      id: "Collapse.root.children",
      says: "children are the content",
      about: "prop children",
      fixture: collapse(),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Collapse.transition.calls",
      says: "a change of expanded calls onTransitionStart once, and onTransitionEnd once its transition has run",
      about: "prop onTransitionStart",
      fixture: unbuilt("Collapse", handled(), content),
      assert: async ({ update }) => {
        calls.length = 0;
        update({ expanded: false });
        expect(calls, "at the change").toEqual(["start"]);
        await vi.waitFor(() => expect(calls, "after the transition").toEqual(["start", "end"]));
      },
      status: "holds",
    },
    {
      id: "Collapse.transition.first-render",
      says: "onTransitionEnd is not called on the first render",
      about: "prop onTransitionEnd",
      fixture: unbuilt("Collapse", handled(), content),
      assert: async () => {
        calls.length = 0;
        await atRest();
        expect(calls, "the calls").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Collapse.root.class",
      says: "class lands on the root beside its part's class",
      about: "every part",
      fixture: given({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the consumer's class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Collapse.root.others",
      says: "an attribute Collapse does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: given({ "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Collapse.root.id",
      says: 'id="spec-collapse" lands on the root',
      about: "every part",
      fixture: given({ id: "spec-collapse" }),
      assert: ({ root }) => expect(root.id, "id").toBe("spec-collapse"),
      status: "holds",
    },
    ...[undefined, 0].map((transitionDuration) => {
      let received: unknown;
      return {
        id: transitionDuration === 0 ? "Collapse.duration.zero-ref" : "Collapse.root.ref",
        says: `ref receives the root element${transitionDuration === 0 ? ", with transitionDuration={0} too" : ""}`,
        about: transitionDuration === 0 ? "prop transitionDuration" : "every part",
        fixture: given({ transitionDuration, ref: (element: unknown) => (received = element) }),
        assert: ({ root }) => expect(received, "the element ref receives").toBe(root),
        status: "holds",
      } satisfies CollapseEntry;
    }),
    {
      id: "Collapse.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: collapse({ style: { color: salmon } }),
      assert: ({ root }) => expect(computed(root, "color"), "style").toBe(salmon),
      status: "holds",
    },
    {
      id: "Collapse.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: given({
        style: [
          (theme: unknown) => ({ color: olive, "outline-color": theme === undefined ? "" : olive }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later one").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Collapse.style.string",
      says: "style given a string is written as given, a later longhand and !important kept, beside the size the panel measured",
      about: "every part",
      decision: "Q386",
      fixture: given({ style: "margin: 1px; margin-top: 2px; color: rgb(1, 2, 3) !important" }),
      assert: async ({ root, update }) => {
        const measured = () => root.style.getPropertyValue("--collapsible-panel-height");
        await vi.waitFor(() => expect(measured(), "the size").toBe("auto"));
        expect(root.style.getPropertyPriority("color"), "!important").toBe("important");
        expect(computed(root, "margin-top"), "the longhand").toBe("2px");
        update({ style: "margin: 5px; margin-top: 2px" });
        expect(computed(root, "margin-left"), "the new shorthand").toBe("5px");
        expect(computed(root, "margin-top"), "the longhand after it").toBe("2px");
        expect(root.style.color, "a declaration taken away").toBe("");
        expect(measured(), "the size after an update").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "Collapse.visibility.hidden-from",
      says: 'hiddenFrom="md" hides the root at and above md and shows it below',
      about: "every part",
      fixture: collapse({ hiddenFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), `at ${md}px`).toBe(true));
        await atWidth(md - 1, () => expect(hidden(root), `below ${md}px`).toBe(false));
      },
      status: "holds",
    },
    {
      id: "Collapse.visibility.visible-from",
      says: 'visibleFrom="md" shows the root at and above md and hides it below',
      about: "every part",
      fixture: collapse({ visibleFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), `at ${md}px`).toBe(false));
        await atWidth(md - 1, () => expect(hidden(root), `below ${md}px`).toBe(true));
      },
      status: "holds",
    },
    {
      id: "Collapse.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root and lightHidden={false} shows it",
      about: "every part",
      fixture: {
        ...collapse({ lightHidden: true }),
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
      id: "Collapse.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root and darkHidden={false} shows it",
      about: "every part",
      fixture: {
        ...collapse({ darkHidden: true }),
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
      id: "Collapse.style-props.root",
      says: "each style prop sets its properties on the root, which take back their values when the prop is taken away",
      about: "every part",
      fixture: collapse({ transitionDuration: 0 }),
      assert: (rendered) => expectStyleProps(rendered),
      status: "holds",
    },
    {
      id: "Collapse.mod.forms",
      says: "mod given a string writes that data attribute, and given a record writes each key with a value as one, on the root",
      about: "every part",
      fixture: given({ mod: "test" }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-test"), "a string").toBe(true);
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    ...unstyledCollapses.map(([where, id, build]): CollapseEntry => ({
      id: `Collapse.unstyled.motion-${id}`,
      says: `unstyled given ${where} keeps the motion over transitionDuration and its clip`,
      about: "prop transitionDuration",
      decision: "Q518",
      fixture: build({ transitionDuration: 400 }),
      assert: ({ root, update }) => {
        expect(computed(root, "transition-duration"), "the duration").toBe("0.4s");
        expect(computed(root, "transition-property"), "the properties").toBe("height, opacity");
        update({ animateOpacity: false });
        expect(computed(root, "transition-property"), "no fade").toBe("height");
        update({ expanded: false });
        expect(computed(root, "overflow-y"), "collapsing").toBe("clip");
      },
      status: "holds",
    })),
    ...unstyledCollapses.map(([where, id, build]): CollapseEntry => ({
      id: `Collapse.unstyled.hidden-${id}`,
      says: `unstyled given ${where} leaves collapsed content hidden`,
      about: "prop expanded",
      decision: "Q518",
      fixture: build({ expanded: false }),
      assert: ({ root }) => expect(root.checkVisibility(), "shown").toBe(false),
      status: "holds",
    })),
    {
      id: "Collapse.unstyled.reduced-motion",
      says: "an unstyled Collapse changes at once under prefers-reduced-motion: reduce",
      about: "prop transitionDuration",
      decision: "Q518",
      fixture: collapse({ unstyled: true, transitionDuration: 400 }),
      media: { reducedMotion: true },
      assert: ({ root }) =>
        expect(computed(root, "transition-duration"), "the duration").toBe("0s"),
      status: "holds",
    },
    {
      id: "Collapse.duration.default",
      says: "transitionDuration and transitionTimingFunction left unset are 200ms and ease",
      about: "prop transitionDuration",
      fixture: collapse(),
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "the duration").toBe("0.2s");
        expect(computed(root, "transition-timing-function"), "the timing function").toBe("ease");
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.zero-root",
      says: "with transitionDuration={0} and keepMounted={false} a collapsed Collapse keeps its root, empty and hidden",
      about: "prop transitionDuration",
      decision: "Q513",
      fixture: collapse({ expanded: false, transitionDuration: 0, keepMounted: false }),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe("");
        expect(root.checkVisibility(), "shown").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.zero-calls",
      says: "with transitionDuration={0} a change of expanded still calls onTransitionStart, then onTransitionEnd, once each",
      about: "prop transitionDuration",
      decision: "Q513",
      fixture: unbuilt("Collapse", { ...handled(), transitionDuration: 0 }, content),
      assert: async ({ update }) => {
        calls.length = 0;
        update({ expanded: false });
        await vi.waitFor(() => expect(calls, "the calls").toEqual(["start", "end"]));
      },
      status: "holds",
    },
    {
      id: "Collapse.duration.zero-end-state",
      says: "with transitionDuration={0} a change shows or hides the content with no transition",
      about: "prop transitionDuration",
      fixture: collapse({ expanded: false, transitionDuration: 0 }),
      assert: async ({ root, update }) => {
        expect(computed(root, "transition-duration"), "the duration").toBe("0s");
        update({ expanded: true });
        await vi.waitFor(() => expect(root.offsetHeight, "the height").toBeGreaterThan(0));
        update({ expanded: false });
        await vi.waitFor(() => expect(root.checkVisibility(), "shown").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Collapse.overflow.at-rest",
      says: "content that reaches past an expanded Collapse shows",
      about: "prop expanded",
      fixture: collapse(),
      assert: ({ root }) => expect(computed(root, "overflow-y"), "the overflow").toBe("visible"),
      status: "holds",
    },
    {
      id: "Collapse.overflow.moving",
      says: "content is cut to the box while the size moves, both ways",
      about: "prop expanded",
      fixture: collapse({ transitionDuration: 400 }),
      assert: ({ root, update }) => {
        update({ expanded: false });
        expect(computed(root, "overflow-y"), "collapsing").toBe("clip");
        update({ expanded: true });
        expect(computed(root, "overflow-y"), "expanding").toBe("clip");
      },
      status: "holds",
    },
    {
      id: "Collapse.accessibility.collapsed",
      says: "content that is collapsing cannot take focus, from the start of the change",
      about: "prop expanded",
      fixture: collapse({ transitionDuration: 400 }),
      assert: ({ root, update }) => {
        expect(root.inert, "expanded").toBe(false);
        update({ expanded: false });
        expect(root.inert, "collapsing").toBe(true);
        update({ expanded: true });
        expect(root.inert, "expanding").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Collapse.display.expanding",
      says: "a Collapse given display: flex lays out as a block while it expands, and as given at rest",
      about: "prop expanded",
      decision: "Q461",
      fixture: collapse({ expanded: false, transitionDuration: 50, style: { display: "flex" } }),
      assert: async ({ root, update }) => {
        update({ expanded: true });
        expect(computed(root, "display"), "expanding").toBe("block");
        await vi.waitFor(() => expect(computed(root, "display"), "expanded").toBe("flex"));
      },
      status: "holds",
    },
    {
      id: "Collapse.transition.hidden-ancestor",
      says: "content expanded while an ancestor hides it has its full height once the ancestor shows",
      about: "prop expanded",
      fixture: collapse({ expanded: false, transitionDuration: 50, style: "line-height: 40px" }),
      assert: async ({ root, container, update }) => {
        container.style.display = "none";
        update({ expanded: true });
        expect(root.hasAttribute("data-moving"), "expanding").toBe(true);
        await drawnUntil(() => !root.hasAttribute("data-moving"), "it is still expanding");
        container.style.display = "";
        await vi.waitFor(() => expect(root.offsetHeight, "the height").toBe(40));
      },
      status: "holds",
    },
  ],
};
