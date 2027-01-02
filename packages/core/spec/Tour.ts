import { expect, vi } from "vite-plus/test";
import {
  atRest,
  computed,
  computedAs,
  fixture,
  functionEntry,
  systemColor,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { inTheWindow, tourMembers, tourOfParts, tourPosition } from "#/spec/tour-members.ts";
import { type TourEntry, tourReference as reference } from "#/spec/tour-reference.ts";

const { salmon } = testColours;

const theBody = "body";

const still = { withinPortal: false, transitionProps: { duration: 0 }, stepTransitionDuration: 0 };

const twoSteps = [
  unbuilt("Tour.Step", { target: theBody, title: "First" }, "The first body."),
  unbuilt("Tour.Step", { title: "Second" }),
];

const tour = (props: Props = {}): Fixture =>
  unbuilt("Tour", { active: true, withScrollIntoView: false, ...still, ...props }, twoSteps);

const buttonNamed = ({ all }: Pick<Rendered, "all">, name: string) => {
  const found = all({ part: "navigationButton" }).find(({ textContent }) => textContent === name);
  if (found === undefined) throw new Error(`the tour has no button ${name}.`);
  return found;
};

const titleOf = ({ at }: Pick<Rendered, "at">) => at({ part: "title" }).textContent;

const calls = () => vi.fn<(...given: unknown[]) => void>();

const pressed = (key: string) =>
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));

const spies = {
  close: calls(),
  change: calls(),
  open: calls(),
  closed: calls(),
  scrolled: calls(),
  exited: calls(),
};

const spotlightOf = ({ at }: Pick<Rendered, "at">) =>
  ["x", "y", "width", "height", "rx"].map((name) =>
    Number(at({ part: "spotlight" }).getAttribute(name)),
  );

const variableEntry = (
  variable: (typeof reference.variables)[number],
  part: (typeof reference.parts)[number],
  property: string,
  value: string,
  props: Props = {},
): TourEntry => ({
  id: `Tour.variables.${variable.slice("--tour-".length)}`,
  says: `${variable} from vars is the ${property} of the ${part}`,
  about: `variable ${variable}`,
  fixture: tour({ ...props, vars: () => ({ root: { [variable]: value } }) }),
  assert: ({ at }) => {
    expect(computed(at({ part }), property), property).toBe(computedAs(property, value));
  },
  status: "holds",
});

export const tourSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Tour",
      reference,
      fixture: tour,
      otherPartsWith: { mode: "beacon" },
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Tour", tour).filter(
      ({ id }) => id !== "Tour.style-props.position",
    ),
    tourPosition(tour()),
    ...tourMembers,
    {
      id: "Tour.active.shows",
      says: "active shows the step the tour is on, and without it there is neither a tooltip, an overlay nor a beacon",
      about: "prop active",
      fixture: tour({ active: undefined }),
      assert: (rendered) => {
        expect(rendered.parts(), "parts").toEqual(["root"]);
        rendered.update({ active: true });
        expect(titleOf(rendered), "title").toBe("First");
      },
      status: "holds",
    },
    {
      id: "Tour.on-close.user",
      says: "onClose is called as Skip, the close button, Escape and Close on the last step end the tour",
      about: "prop onClose",
      fixture: tour({ onClose: spies.close }),
      assert: (rendered) => {
        spies.close.mockClear();
        buttonNamed(rendered, "Skip").click();
        rendered.at({ part: "closeButton" }).click();
        pressed("Escape");
        expect(spies.close, "calls").toHaveBeenCalledTimes(3);
        rendered.update({ step: 1 });
        buttonNamed(rendered, "Close").click();
        expect(spies.close, "calls").toHaveBeenCalledTimes(4);
        rendered.update({ active: false });
        expect(spies.close, "calls after the app ends it").toHaveBeenCalledTimes(4);
      },
      status: "holds",
    },
    {
      id: "Tour.step.controlled",
      says: "step is the step that shows, and Next asks for another through onStepChange",
      about: "prop step",
      fixture: tour({ step: 0, onStepChange: spies.change }),
      assert: (rendered) => {
        spies.change.mockClear();
        buttonNamed(rendered, "Next").click();
        expect(spies.change.mock.calls, "asked").toEqual([[1]]);
        expect(titleOf(rendered), "title").toBe("First");
        rendered.update({ step: 1 });
        expect(titleOf(rendered), "title of step 1").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "Tour.default-step.start",
      says: "defaultStep is the step an uncontrolled tour starts at",
      about: "prop defaultStep",
      fixture: tour({ defaultStep: 1 }),
      assert: (rendered) => {
        expect(titleOf(rendered), "title").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "Tour.on-step-change.asked",
      says: "onStepChange gets the step a button asks for",
      about: "prop onStepChange",
      fixture: tour({ defaultStep: 1, onStepChange: spies.change }),
      assert: (rendered) => {
        spies.change.mockClear();
        buttonNamed(rendered, "Back").click();
        expect(spies.change.mock.calls, "asked").toEqual([[0]]);
      },
      status: "holds",
    },
    {
      id: "Tour.on-step-open.each",
      says: "onStepOpen gets each step as it opens",
      about: "prop onStepOpen",
      fixture: tour({ active: false, step: 0, onStepOpen: spies.open }),
      assert: ({ update }) => {
        spies.open.mockClear();
        update({ active: true });
        update({ step: 1 });
        expect(spies.open.mock.calls, "opened").toEqual([[0], [1]]);
      },
      status: "holds",
    },
    {
      id: "Tour.on-step-close.each",
      says: "onStepClose gets each step as it closes",
      about: "prop onStepClose",
      fixture: tour({ step: 0, onStepClose: spies.closed }),
      assert: ({ update }) => {
        spies.closed.mockClear();
        update({ step: 1 });
        update({ active: false });
        expect(spies.closed.mock.calls, "closed").toEqual([[0], [1]]);
      },
      status: "holds",
    },
    {
      id: "Tour.mode.beacon",
      says: 'mode="beacon" shows a beacon for each step that has a target and no tooltip, and a press on one opens its step',
      about: "prop mode",
      fixture: tour({ mode: "beacon" }),
      assert: async ({ all, at }) => {
        await atRest();
        expect(all({ part: "beacon" }), "beacons").toHaveLength(1);
        expect(all({ part: "tooltip" }), "tooltips").toHaveLength(0);
        at({ part: "beacon" }).click();
        await atRest();
        expect(at({ part: "title" }).textContent, "title").toBe("First");
        expect(all({ part: "beacon" }), "beacons beside an open step").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.off",
      says: "withOverlay={false} leaves the overlay out",
      about: "prop withOverlay",
      fixture: tour({ withOverlay: false }),
      assert: ({ all, update }) => {
        expect(all({ part: "overlay" }), "overlays").toHaveLength(0);
        update({ withOverlay: true });
        expect(all({ part: "overlay" }), "overlays").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.interaction",
      says: "withOverlayInteraction marks the overlay and lets presses through it",
      about: "prop withOverlayInteraction",
      fixture: tour(),
      assert: ({ at, update }) => {
        expect(computed(at({ part: "overlay" }), "pointer-events"), "pointer events").toBe("auto");
        update({ withOverlayInteraction: true });
        const overlay = at({ part: "overlay" });
        expect(overlay.hasAttribute("data-with-overlay-interaction"), "its mark").toBe(true);
        expect(computed(overlay, "pointer-events"), "pointer events").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Tour.close-button.off",
      says: "withCloseButton={false} leaves the close button out",
      about: "prop withCloseButton",
      fixture: tour({ withCloseButton: false }),
      assert: ({ all, update }) => {
        expect(all({ part: "closeButton" }), "close buttons").toHaveLength(0);
        update({ withCloseButton: true });
        expect(all({ part: "closeButton" }), "close buttons").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Tour.keyboard.arrows",
      says: "the arrow keys go on and back, and withKeyboardNavigation={false} stops them",
      about: "prop withKeyboardNavigation",
      fixture: tour(),
      assert: (rendered) => {
        document.documentElement.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }),
        );
        rendered.update({});
        expect(titleOf(rendered), "after the right arrow").toBe("Second");
        rendered.update({ withKeyboardNavigation: false });
        document.documentElement.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
        );
        rendered.update({});
        expect(titleOf(rendered), "after the left arrow").toBe("Second");
      },
      status: "holds",
    },
    {
      id: "Tour.scroll.off",
      says: "withScrollIntoView={false} brings no target into view, not even through scrollToHandler",
      about: "prop withScrollIntoView",
      fixture: tour({ active: false, scrollToHandler: spies.scrolled }),
      assert: ({ update }) => {
        spies.scrolled.mockClear();
        update({ active: true });
        expect(spies.scrolled, "calls").not.toHaveBeenCalled();
      },
      status: "holds",
    },
    {
      id: "Tour.scroll.handler",
      says: "scrollToHandler gets the target of the step that opens",
      about: "prop scrollToHandler",
      fixture: tour({
        active: false,
        withScrollIntoView: true,
        scrollToHandler: spies.scrolled,
      }),
      assert: async ({ update }) => {
        spies.scrolled.mockClear();
        update({ active: true });
        await atRest();
        expect(spies.scrolled.mock.calls, "targets").toEqual([[document.body]]);
      },
      status: "holds",
    },
    {
      id: "Tour.spotlight.padding",
      says: "spotlightPadding is the room between the target and the edge of the hole, 8 unless given",
      about: "prop spotlightPadding",
      fixture: tour(),
      assert: async (rendered) => {
        await atRest();
        const { left, width } = document.body.getBoundingClientRect();
        const [x, , wide] = spotlightOf(rendered);
        expect([x, wide], "by default").toEqual([left - 8, width + 16]);
        rendered.update({ spotlightPadding: 0 });
        expect(spotlightOf(rendered)[0], "at 0").toBe(left);
      },
      status: "holds",
    },
    {
      id: "Tour.spotlight.radius",
      says: "spotlightRadius rounds the corners of the hole, 4 unless given",
      about: "prop spotlightRadius",
      fixture: tour(),
      assert: async (rendered) => {
        await atRest();
        expect(spotlightOf(rendered)[4], "by default").toBe(4);
        rendered.update({ spotlightRadius: 0 });
        expect(spotlightOf(rendered)[4], "at 0").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Tour.escape.off",
      says: "closeOnEscape={false} keeps the tour on at Escape",
      about: "prop closeOnEscape",
      fixture: tour({ closeOnEscape: false, onClose: spies.close }),
      assert: ({ update }) => {
        spies.close.mockClear();
        pressed("Escape");
        expect(spies.close, "calls").not.toHaveBeenCalled();
        update({ closeOnEscape: true });
        pressed("Escape");
        expect(spies.close, "calls").toHaveBeenCalledTimes(1);
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.press",
      says: "a press on the overlay ends the tour with closeOnOverlayClick and does nothing without it",
      about: "prop closeOnOverlayClick",
      fixture: tour({ onClose: spies.close }),
      assert: ({ at, update }) => {
        spies.close.mockClear();
        const press = () =>
          at({ part: "overlay" }).dispatchEvent(new MouseEvent("click", { bubbles: true }));
        press();
        expect(spies.close, "calls").not.toHaveBeenCalled();
        update({ closeOnOverlayClick: true });
        press();
        expect(spies.close, "calls").toHaveBeenCalledTimes(1);
      },
      status: "holds",
    },
    {
      id: "Tour.labels.merged",
      says: "labels replaces each text it gives and leaves the others",
      about: "prop labels",
      fixture: tour({
        labels: { skip: "Leave", stepCounter: (at: number, of: number) => `Step ${at} / ${of}` },
      }),
      assert: ({ all, at }) => {
        expect(
          all({ part: "navigationButton" }).map(({ textContent }) => textContent),
          "buttons",
        ).toEqual(["Leave", "Next"]);
        expect(at({ part: "stepCounter" }).textContent, "counter").toBe("Step 1 / 2");
        expect(at({ part: "closeButton" }).getAttribute("aria-label"), "close button").toBe(
          "Close",
        );
      },
      status: "holds",
    },
    {
      id: "Tour.portal.in-place",
      says: "withinPortal={false} renders the tour where it is written",
      about: "prop withinPortal",
      fixture: tour(),
      assert: ({ container, root }) => {
        expect(container.contains(root), "where it is written").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Tour.portal.props",
      says: "portalProps reach the portal of the tour",
      about: "prop portalProps",
      fixture: fixture("Box", {}, "Page"),
      assert: ({ beside, container, classOf }) => {
        const shown = beside(
          tour({
            withinPortal: true,
            portalProps: { id: "tour-portal", reuseTargetNode: false },
          }),
        );
        const root = document.querySelector(
          `#tour-portal .${classOf({ of: "Tour", part: "root" })}`,
        );
        expect(root, "the root in its portal").not.toBeNull();
        expect(container.contains(root), "where it is written").toBe(false);
        shown.unmount();
      },
      status: "holds",
    },
    {
      id: "Tour.z-index.value",
      says: "zIndex is the z-index of the root, 10000 unless given",
      about: "prop zIndex",
      fixture: tour(),
      assert: ({ root, update }) => {
        expect(computed(root, "z-index"), "default").toBe("10000");
        update({ zIndex: 3 });
        expect(computed(root, "z-index"), "3").toBe("3");
      },
      status: "holds",
    },
    {
      id: "Tour.transition.props",
      says: "transitionProps gives the tooltip its transition, and its onExited runs once the tooltip is gone",
      about: "prop transitionProps",
      fixture: tour({ transitionProps: { duration: 40, onExited: spies.exited } }),
      assert: async ({ all, update }) => {
        spies.exited.mockClear();
        await vi.waitFor(() => expect(all({ part: "tooltip" }), "tooltips").toHaveLength(1));
        update({ active: false });
        expect(all({ part: "tooltip" }), "tooltips on their way out").toHaveLength(1);
        await vi.waitFor(() => expect(all({ part: "tooltip" }), "tooltips").toHaveLength(0));
        expect(spies.exited, "onExited").toHaveBeenCalledTimes(1);
      },
      status: "holds",
    },
    {
      id: "Tour.step-transition.duration",
      says: "stepTransitionDuration is how long the tooltip moves from one step to the next, 300 milliseconds unless given",
      about: "prop stepTransitionDuration",
      fixture: tour({ step: 0, stepTransitionDuration: undefined }),
      assert: ({ at, update }) => {
        update({ step: 1 });
        const { transitionDuration, transitionProperty } = at({ part: "tooltip" }).style;
        expect(transitionProperty, "properties").toContain("left, top");
        expect(transitionDuration, "duration").toContain("300ms");
        update({ step: 0, stepTransitionDuration: 50 });
        expect(at({ part: "tooltip" }).style.transitionDuration, "duration").toContain("50ms");
      },
      status: "holds",
    },
    {
      id: "Tour.max-width.value",
      says: "maxWidth is the width of the tooltip in pixels, 360 unless given",
      about: "prop maxWidth",
      fixture: tour(),
      assert: ({ at, update }) => {
        expect(computed(at({ part: "tooltip" }), "width"), "by default").toBe("360px");
        update({ maxWidth: 200 });
        expect(computed(at({ part: "tooltip" }), "width"), "at 200").toBe("200px");
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.color",
      says: "overlayColor is the colour of the overlay",
      about: "prop overlayColor",
      fixture: tour({ overlayColor: salmon }),
      assert: ({ at }) => {
        const [, layer] = at({ part: "overlay" }).querySelectorAll(":scope > rect, defs");
        expect(getComputedStyle(layer).fill, "fill").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Tour.color.value",
      says: "color is the colour of the button that goes on and of the beacons",
      about: "prop color",
      fixture: tour({ color: salmon }),
      assert: async (rendered) => {
        expect(computed(buttonNamed(rendered, "Next"), "background-color"), "Next").toBe(salmon);
        rendered.update({ mode: "beacon" });
        await atRest();
        expect(computed(rendered.at({ part: "beacon" }), "background-color"), "beacon").toBe(
          salmon,
        );
      },
      status: "holds",
    },
    {
      id: "Tour.shadow.value",
      says: "tooltipShadow is the shadow of the tooltip",
      about: "prop tooltipShadow",
      fixture: tour({ tooltipShadow: "0 0 3px red" }),
      assert: ({ at }) => {
        expect(computed(at({ part: "tooltip" }), "box-shadow"), "shadow").toBe(
          computedAs("box-shadow", "0 0 3px red"),
        );
      },
      status: "holds",
    },
    {
      id: "Tour.children.steps",
      says: "children are the steps, each with its title and its body, and a step without a title or a body draws neither",
      about: "prop children",
      fixture: tour({ step: 0 }),
      assert: ({ all, at, update }) => {
        expect(at({ part: "body" }).textContent, "body").toBe("The first body.");
        update({ step: 1 });
        expect(at({ part: "title" }).textContent, "title").toBe("Second");
        expect(all({ part: "body" }), "bodies").toHaveLength(0);
      },
      status: "holds",
    },
    variableEntry("--tour-z-index", "root", "z-index", "7"),
    {
      id: "Tour.variables.overlay-color",
      says: "--tour-overlay-color from vars fills the overlay",
      about: "variable --tour-overlay-color",
      fixture: tour({ vars: () => ({ root: { "--tour-overlay-color": salmon } }) }),
      assert: ({ at }) => {
        const layer = at({ part: "overlay" }).querySelector(":scope > rect");
        if (layer === null) throw new Error("the overlay has no layer.");
        expect(getComputedStyle(layer).fill, "fill").toBe(salmon);
      },
      status: "holds",
    },
    variableEntry("--tour-tooltip-radius", "tooltip", "border-top-left-radius", "3px"),
    variableEntry("--tour-tooltip-shadow", "tooltip", "box-shadow", "0 0 2px red"),
    variableEntry("--tour-color", "navigationButton", "--tour-color", salmon),
    ...(
      [
        ["--tour-beacon-size", "width", "20px"],
        ["--tour-beacon-color", "background-color", salmon],
      ] as const
    ).map(([variable, property, value]) => ({
      ...variableEntry(variable, "beacon", property, value, { mode: "beacon" }),
      assert: async ({ at }: Rendered) => {
        await atRest();
        expect(computed(at({ part: "beacon" }), property), property).toBe(value);
      },
    })),
    {
      id: "Tour.dialog.named",
      says: "the tooltip is a dialog that its title names and its body describes, and a step without a title is named by its place",
      about: "part tooltip",
      fixture: unbuilt("Tour", { active: true, step: 0, ...still }, [
        unbuilt("Tour.Step", { title: "First" }, "The first body."),
        unbuilt("Tour.Step", {}, "The second body."),
      ]),
      assert: ({ at, update }) => {
        const tooltip = at({ part: "tooltip" });
        expect(tooltip.getAttribute("role"), "role").toBe("dialog");
        expect(tooltip.getAttribute("aria-labelledby"), "named by").toBe(at({ part: "title" }).id);
        expect(tooltip.getAttribute("aria-describedby"), "described by").toBe(
          at({ part: "body" }).id,
        );
        update({ step: 1 });
        expect(tooltip.hasAttribute("aria-labelledby"), "named by a title").toBe(false);
        expect(tooltip.getAttribute("aria-label"), "name").toBe("2 of 2");
      },
      status: "holds",
    },
    {
      id: "Tour.root.top-layer",
      says: "the root is in the top layer while the tour is active",
      about: "part root",
      fixture: tour(),
      assert: async ({ root, update }) => {
        expect(root.matches(":popover-open"), "shown").toBe(true);
        update({ active: false });
        await vi.waitFor(() => expect(root.matches(":popover-open"), "shown").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.hole",
      says: "Tour.Overlay leaves a hole around targetRect with the padding and the radius of the tour, and none without it",
      about: "export TourOverlay",
      fixture: tourOfParts({ TourRoot: { spotlightPadding: 5, spotlightRadius: 2 } }),
      assert: ({ all, at, update }) => {
        const { left, top, width, height } = inTheWindow;
        const hole = at({ of: "TourOverlay", part: "spotlight" });
        expect(
          ["x", "y", "width", "height", "rx"].map((name) => Number(hole.getAttribute(name))),
          "the hole",
        ).toEqual([left - 5, top - 5, width + 10, height + 10, 2]);
        update({ targetRect: null }, 1);
        expect(all({ of: "TourOverlay", part: "spotlight" }), "holes").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.line",
      says: "a thin line around the hole takes the system's text colour with forced colours",
      about: "export TourOverlay",
      fixture: tourOfParts(),
      media: { forcedColors: true },
      assert: ({ at, update }) => {
        const line = () =>
          at({ of: "TourOverlay", part: "root" }).querySelector(':scope > rect[fill="none"]');
        const drawn = line();
        if (drawn === null) throw new Error("the hole has no line.");
        const { stroke, strokeWidth } = getComputedStyle(drawn);
        expect([stroke, strokeWidth], "the line").toEqual([systemColor("CanvasText"), "1px"]);
        update({ targetRect: null }, 1);
        expect(line(), "without a hole").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Tour.overlay.own",
      says: "color and withInteraction of Tour.Overlay replace those of the tour",
      about: "export TourOverlay",
      fixture: tourOfParts({ TourOverlay: { color: salmon, withInteraction: true } }),
      assert: ({ at }) => {
        const overlay = at({ of: "TourOverlay", part: "root" });
        const layer = overlay.querySelector(":scope > rect");
        if (layer === null) throw new Error("the overlay has no layer.");
        expect(getComputedStyle(layer).fill, "fill").toBe(salmon);
        expect(computed(overlay, "pointer-events"), "pointer events").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Tour.tooltip.mounted",
      says: "Tour.Tooltip shows while mounted",
      about: "export TourTooltip",
      fixture: tourOfParts(),
      assert: ({ all, update }) => {
        expect(all({ of: "TourTooltip", part: "root" }), "mounted").toHaveLength(1);
        update({ mounted: false }, 2);
        expect(all({ of: "TourTooltip", part: "root" }), "not mounted").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Tour.compound.not-active",
      says: "Tour.Root renders nothing until it is active",
      about: "export TourRoot",
      fixture: fixture("Box", {}, [tourOfParts({ TourRoot: { active: false } })]),
      assert: ({ all, update }) => {
        expect(all({ of: "TourRoot", part: "root" }), "roots").toHaveLength(0);
        update({ active: true }, 1);
        expect(all({ of: "TourRoot", part: "root" }), "roots").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Tour.compound.count",
      says: "stepsCount of Tour.Root is the number of steps its parts tell",
      about: "export TourRoot",
      fixture: tourOfParts(),
      assert: ({ at, update }) => {
        expect(at({ of: "TourNavigation", part: "stepCounter" }).textContent, "counter").toBe(
          "1 of 3",
        );
        update({ stepsCount: 5 });
        expect(at({ of: "TourNavigation", part: "stepCounter" }).textContent, "counter").toBe(
          "1 of 5",
        );
      },
      status: "holds",
    },
    {
      id: "Tour.title.heading",
      says: "Tour.Title is a heading that names the tooltip by its own id",
      about: "export TourTitle",
      fixture: tourOfParts({ TourTitle: { id: "own-title" } }),
      assert: ({ at }) => {
        expect(at({ of: "TourTitle", part: "root" }).localName, "element").toBe("h3");
        expect(
          at({ of: "TourTooltip", part: "root" }).getAttribute("aria-labelledby"),
          "named by",
        ).toBe("own-title");
      },
      status: "holds",
    },
    {
      id: "Tour.body.describes",
      says: "Tour.Body describes the tooltip by its own id",
      about: "export TourBody",
      fixture: tourOfParts({ TourBody: { id: "own-body" } }),
      assert: ({ at }) => {
        expect(
          at({ of: "TourTooltip", part: "root" }).getAttribute("aria-describedby"),
          "described by",
        ).toBe("own-body");
      },
      status: "holds",
    },
    {
      id: "Tour.navigation.buttons",
      says: "Tour.Navigation has Skip and Next on the first step, Skip, Back and Close on the last, and tells the step politely",
      about: "export TourNavigation",
      fixture: tourOfParts(),
      assert: ({ all, at, update }) => {
        const names = () =>
          all({ of: "TourNavigation", part: "navigationButton" }).map(
            ({ textContent }) => textContent,
          );
        expect(names(), "on the first step").toEqual(["Skip", "Next"]);
        update({ step: 2 });
        expect(names(), "on the last step").toEqual(["Skip", "Back", "Close"]);
        expect(
          at({ of: "TourNavigation", part: "stepCounter" }).getAttribute("aria-live"),
          "how the counter is told",
        ).toBe("polite");
      },
      status: "holds",
    },
    {
      id: "Tour.close.press",
      says: "Tour.CloseButton ends the tour and is named by labels.close",
      about: "export TourCloseButton",
      fixture: tourOfParts({ TourRoot: { onClose: spies.close, labels: { close: "End" } } }),
      assert: ({ at }) => {
        spies.close.mockClear();
        const button = at({ of: "TourCloseButton", part: "root" });
        expect(button.getAttribute("aria-label"), "name").toBe("End");
        button.click();
        expect(spies.close, "calls").toHaveBeenCalledTimes(1);
      },
      status: "holds",
    },
    {
      id: "Tour.beacon.target",
      says: "Tour.Beacon is a button named by labels.beacon, and there is none until its target is on the page",
      about: "export TourBeacon",
      fixture: tourOfParts(),
      assert: ({ all, at, update }) => {
        const beacon = at({ of: "TourBeacon", part: "root" });
        expect(beacon.localName, "element").toBe("button");
        expect(beacon.getAttribute("aria-label"), "name").toBe("Start tour");
        update({ target: "#not-on-the-page" }, 7);
        expect(all({ of: "TourBeacon", part: "root" }), "beacons").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Tour.step.renders-nothing",
      says: "Tour.Step renders nothing by itself",
      about: "export TourStep",
      fixture: fixture("Box", {}, [unbuilt("Tour.Step", { title: "Alone" }, "Nothing")]),
      assert: ({ root }) => {
        expect(root.textContent, "text").toBe("");
      },
      status: "holds",
    },
    functionEntry<typeof reference>({
      id: "Tour.create.outside",
      says: "createTour outside a Tour throws an error that names both",
      about: "export createTour",
      assert: ({ exports, inside }) => {
        expect(() =>
          inside(() => Reflect.apply(Object(exports.createTour), undefined, [])),
        ).toThrow("createTour must be rendered inside Tour or Tour.Root.");
      },
    }),
    ...(
      [
        ["overlay", "the layer over the page"],
        ["spotlight", "the hole in the overlay"],
        ["title", "the title of the step"],
        ["body", "the text of the step"],
        ["navigation", "the row of buttons"],
        ["navigationButton", "each button of that row"],
        ["closeButton", "the button in the corner"],
        ["stepCounter", "the place in the tour"],
      ] as const
    ).map(([part, what]): TourEntry => ({
      id: `Tour.part-styles.${part.toLowerCase()}`,
      says: `styles.${part} reaches ${what}`,
      about: `part ${part}`,
      fixture: tour({ styles: { [part]: { "--spec-reached": part } } }),
      assert: ({ all }) => {
        for (const element of all({ part })) {
          expect(element.style.getPropertyValue("--spec-reached"), part).toBe(part);
        }
        expect(all({ part }).length, `each ${part}`).toBeGreaterThan(0);
      },
      status: "holds",
    })),
    ...(["beacon", "beaconPulse"] as const).map((part): TourEntry => ({
      id: `Tour.part-styles.${part.toLowerCase()}`,
      says: `styles.${part} reaches the ${part === "beacon" ? "beacon" : "ring that pulses around it"}`,
      about: `part ${part}`,
      fixture: tour({ mode: "beacon", styles: { [part]: { "--spec-reached": part } } }),
      assert: async ({ at }) => {
        await atRest();
        expect(at({ part }).style.getPropertyValue("--spec-reached"), part).toBe(part);
      },
      status: "holds",
    })),
  ],
};
