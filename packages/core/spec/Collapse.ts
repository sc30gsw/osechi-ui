import { expect, vi } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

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

const content = "Content";

const collapse = (props: Partial<PropsOf<"Collapse">> = {}) =>
  fixture("Collapse", { expanded: true, ...props }, content);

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
  fixture: (props) => unbuilt("Collapse", { expanded: true, ...props }, content),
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
      says: "a collapsed Collapse given keepMounted={false} renders no content",
      about: "prop keepMounted",
      fixture: collapse({ expanded: false, keepMounted: false }),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe("");
      },
      status: "holds",
    },
    {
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
      says: "an expanded Collapse given transitionDuration={0} keeps the consumer's style",
      about: "prop transitionDuration",
      fixture: collapse({ transitionDuration: 0, style: { "background-color": "red" } }),
      assert: ({ root }) => {
        expect(computed(root, "background-color"), "the background").toBe("rgb(255, 0, 0)");
      },
      status: "holds",
    },
    {
      says: "transitionDuration is the length of the transition in milliseconds",
      about: "prop transitionDuration",
      fixture: collapse({ transitionDuration: 400 }),
      assert: ({ root }) => {
        expect(computed(root, "transition-duration"), "the duration").toBe("0.4s");
      },
      status: { until: "step 11", fails: "the duration: expected '0s'" },
    },
    {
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
      status: { until: "step 11", fails: "a negative duration: expected '0s'" },
    },
    {
      says: "transitionTimingFunction is the timing function of the transition",
      about: "prop transitionTimingFunction",
      fixture: collapse({ transitionTimingFunction: "linear" }),
      assert: ({ root }) => {
        expect(computed(root, "transition-timing-function"), "the timing function").toBe("linear");
      },
      status: { until: "step 11", fails: "the timing function: expected 'ease'" },
    },
    {
      says: 'orientation="horizontal" transitions the width, and the default the height',
      about: "prop orientation",
      fixture: collapse({ orientation: "horizontal" }),
      assert: ({ root, update }) => {
        expect(computed(root, "transition-property"), "horizontal").toBe("width, opacity");
        update({ orientation: "vertical" });
        expect(computed(root, "transition-property"), "vertical").toBe("height, opacity");
      },
      status: { until: "step 11", fails: "horizontal: expected 'all'" },
    },
    {
      says: "animateOpacity={false} transitions the size alone",
      about: "prop animateOpacity",
      fixture: collapse({ animateOpacity: false }),
      assert: ({ root }) => {
        expect(computed(root, "transition-property"), "the properties").toBe("height");
      },
      status: { until: "step 11", fails: "the properties: expected 'all'" },
    },
    {
      says: "children are the content",
      about: "prop children",
      fixture: collapse(),
      assert: ({ root }) => {
        expect(root.textContent, "the content").toBe(content);
      },
      status: "holds",
    },
    {
      says: "a change of expanded calls onTransitionStart once, and onTransitionEnd once its transition has run",
      about: "prop onTransitionStart",
      fixture: unbuilt("Collapse", handled(), content),
      assert: async ({ update }) => {
        calls.length = 0;
        update({ expanded: false });
        expect(calls, "at the change").toEqual(["start"]);
        await vi.waitFor(() => expect(calls, "after the transition").toEqual(["start", "end"]));
      },
      status: { until: "step 11", fails: "at the change: expected [ 'start', 'end' ]" },
    },
    {
      says: "onTransitionEnd is not called on the first render",
      about: "prop onTransitionEnd",
      fixture: unbuilt("Collapse", handled(), content),
      assert: async () => {
        calls.length = 0;
        await new Promise((settled) => setTimeout(settled, 100));
        expect(calls, "the calls").toEqual([]);
      },
      status: "holds",
    },
  ],
};
