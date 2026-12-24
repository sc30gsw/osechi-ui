import { expect } from "vite-plus/test";
import {
  breakpointPixels,
  computed,
  computedAs,
  hidden,
  paletteNames,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Node, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite, stylePropEntries } from "#/spec/shared.ts";

const reference = {
  props: [
    "value",
    "size",
    "thickness",
    "orientation",
    "fillDirection",
    "filledSegmentColor",
    "emptySegmentColor",
    "transitionDuration",
    "label",
    "labelPosition",
    "mod",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root", "svg", "emptySegment", "filledSegment", "label"],
  variables: [
    "--scp-filled-segment-color",
    "--scp-empty-segment-color",
    "--scp-rotation",
    "--scp-transition-duration",
    "--scp-thickness",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SemiCircleProgressEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...statuses } = layoutStatuses;

const progress = (props: Props = {}): Node<"SemiCircleProgress"> =>
  unbuilt("SemiCircleProgress", { value: 40, label: "40%", ...props });

const svg = { part: "svg" } as const;
const emptySegment = { part: "emptySegment" } as const;
const filledSegment = { part: "filledSegment" } as const;
const label = { part: "label" } as const;

const attributes = (element: Element, ...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, element.getAttribute(name)]));

const halfCircle = Math.PI * 88;

const offsetOf = (element: Element) => Number.parseFloat(computed(element, "stroke-dashoffset"));

const turns = [
  ["up", "left-to-right", "rotateY(180deg)"],
  ["up", "right-to-left", "none"],
  ["down", "left-to-right", "rotate(180deg)"],
  ["down", "right-to-left", "rotate(180deg) rotateY(180deg)"],
] as const;

const edges = (inner: Element, outer: Element) => {
  const { top, bottom, height } = inner.getBoundingClientRect();
  const around = outer.getBoundingClientRect();
  return {
    fromTop: Math.round(top - around.top),
    fromBottom: Math.round(around.bottom - bottom),
    offCentre: Math.round(top + height / 2 - around.top - around.height / 2),
  };
};

export const semiCircleProgressSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SemiCircleProgress",
      reference,
      fixture: progress,
      statuses: { ...statuses, "static classes": "holds" },
    }),
    {
      id: "SemiCircleProgress.value.fill",
      says: "value fills that percentage of the half circle: the filled segment is offset by it, and the empty segment by the whole half circle",
      about: "prop value",
      fixture: progress({ value: 40 }),
      assert: ({ at, update }) => {
        expect(offsetOf(at(emptySegment)), "empty segment").toBeCloseTo(halfCircle, 2);
        for (const value of [0, 25, 40, 100]) {
          update({ value });
          expect(offsetOf(at(filledSegment)), `value ${value}`).toBeCloseTo(
            (halfCircle * value) / 100,
            2,
          );
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.value.clamp",
      says: "a value under 0 draws as 0, and one over 100 as 100",
      about: "prop value",
      fixture: progress({ value: -10 }),
      assert: ({ at, update }) => {
        expect(offsetOf(at(filledSegment)), "-10").toBe(0);
        expect(computed(at(filledSegment), "stroke-opacity"), "-10").toBe("0");
        update({ value: 150 });
        expect(offsetOf(at(filledSegment)), "150").toBeCloseTo(halfCircle, 2);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.value.zero",
      says: "the filled segment is clear at 0, so no sliver of it shows, and opaque above 0",
      about: "part filledSegment",
      fixture: progress({ value: 0 }),
      assert: ({ at, update }) => {
        expect(computed(at(filledSegment), "stroke-opacity"), "0").toBe("0");
        update({ value: 1 });
        expect(computed(at(filledSegment), "stroke-opacity"), "1").toBe("1");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.size.drawing",
      says: "size is the drawing's width and the circle's diameter, 200 unless given, and the drawing is half as high",
      about: "prop size",
      fixture: progress(),
      assert: ({ root, at, update }) => {
        const drawn = () => attributes(at(svg), "width", "height", "viewBox");
        expect(drawn(), "no size").toEqual({ width: "200", height: "100", viewBox: "0 0 200 100" });
        expect(root.getBoundingClientRect().width, "the root").toBe(200);
        update({ size: 240 });
        expect(drawn(), "240").toEqual({ width: "240", height: "120", viewBox: "0 0 240 120" });
        expect(root.getBoundingClientRect().width, "the root at 240").toBe(240);
        for (const segment of [emptySegment, filledSegment]) {
          expect(attributes(at(segment), "cx", "cy", "r"), segment.part).toEqual({
            cx: "120",
            cy: "120",
            r: "108",
          });
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.size.given-box",
      says: "a width given to the root or to the label holds its padding, and the drawing keeps its size",
      about: "every part",
      fixture: progress({ w: 300, p: 20, styles: { label: { width: "100px" } } }),
      assert: ({ root, at }) => {
        expect(root.getBoundingClientRect().width, "the root").toBe(300);
        expect(at(label).getBoundingClientRect().width, "the label").toBe(100);
        expect(at(svg).getBoundingClientRect().width, "the drawing").toBe(200);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.thickness.stroke",
      says: "thickness is the stroke width of both segments, 12 unless given, taken from the inside of the circle, and --scp-thickness holds it in rem",
      about: "prop thickness",
      fixture: progress(),
      assert: ({ root, at, update }) => {
        const drawn = () =>
          [emptySegment, filledSegment].map((segment) =>
            attributes(at(segment), "r", "stroke-width"),
          );
        const both = (r: string, width: string) => [
          { r, "stroke-width": width },
          { r, "stroke-width": width },
        ];
        expect(drawn(), "no thickness").toEqual(both("88", "12"));
        expect(computed(root, "--scp-thickness"), "no thickness").toBe("0.75rem");
        update({ thickness: 20 });
        expect(drawn(), "20").toEqual(both("80", "20"));
        expect(computed(root, "--scp-thickness"), "20").toBe("1.25rem");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.thickness.variable",
      says: "--scp-thickness insets the label by twice its value at the bottom and by three times at the center",
      about: "variable --scp-thickness",
      fixture: progress(),
      assert: ({ at, update }) => {
        expect(computed(at(label), "padding-inline-start"), "bottom").toBe("24px");
        update({ thickness: 20 });
        expect(computed(at(label), "padding-inline-end"), "bottom at 20").toBe("40px");
        update({ labelPosition: "center" });
        expect(computed(at(label), "padding-inline-start"), "center at 20").toBe("60px");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.orientation.turn",
      says: "orientation and fillDirection turn the drawing through --scp-rotation: up fills from the left and down hangs under its flat edge, each mirrored by right-to-left",
      about: "variable --scp-rotation",
      fixture: progress(),
      assert: ({ at, update }) => {
        const turn = () => computed(at(svg), "transform");
        const upright = turn();
        for (const [orientation, fillDirection, transform] of turns) {
          update({ orientation, fillDirection });
          expect(turn(), `${orientation} ${fillDirection}`).toBe(
            computedAs("transform", transform),
          );
        }
        update({ orientation: undefined, fillDirection: undefined });
        expect(turn(), "neither given").toBe(upright);
        expect(upright, "neither given").toBe(computedAs("transform", "rotateY(180deg)"));
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.fill-direction.side",
      says: "fillDirection is the side the filled segment starts from, the left unless given, and it does not follow a right-to-left page",
      about: "prop fillDirection",
      fixture: progress({ dir: "rtl" }),
      assert: ({ at, update }) => {
        const turn = () => computed(at(svg), "transform");
        const fromTheLeft = computedAs("transform", "rotateY(180deg)");
        expect(turn(), "not given").toBe(fromTheLeft);
        update({ fillDirection: "right-to-left" });
        expect(turn(), "right-to-left").toBe("none");
        update({ fillDirection: "left-to-right" });
        expect(turn(), "left-to-right").toBe(fromTheLeft);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.orientation.nested",
      says: "a SemiCircleProgress inside an element that sets its variables, such as the label of another, keeps its own turn and colours",
      about: "prop orientation",
      fixture: unbuilt(
        "Box",
        {
          style: {
            "--scp-rotation": "rotate(90deg)",
            "--scp-filled-segment-color": salmon,
            "--scp-empty-segment-color": salmon,
          },
        },
        [progress({ fillDirection: "right-to-left" })],
      ),
      assert: ({ container }) => {
        const drawing = container.querySelector("svg");
        if (drawing === null) throw new Error("the fixture renders no SemiCircleProgress");
        expect(computed(drawing, "transform"), "turn").toBe("none");
        for (const segment of drawing.children) {
          expect(computed(segment, "stroke"), "stroke").not.toBe(salmon);
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.filled-segment-color.value",
      says: "filledSegmentColor paints the filled segment alone: a palette, one of its shades or any CSS colour, blue unless given",
      about: "prop filledSegmentColor",
      fixture: progress(),
      assert: ({ at, update }) => {
        const paint = () => computed(at(filledSegment), "stroke");
        const unset = paint();
        const empty = computed(at(emptySegment), "stroke");
        const painted = paletteNames.map((filledSegmentColor) => {
          update({ filledSegmentColor });
          return [filledSegmentColor, paint()] as const;
        });
        expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(
          paletteNames.length,
        );
        expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
        update({ filledSegmentColor: "red.2" });
        expect(paint(), "red.2").not.toBe(Object.fromEntries(painted)["red"]);
        update({ filledSegmentColor: salmon });
        expect(paint(), "a CSS colour").toBe(salmon);
        expect(computed(at(emptySegment), "stroke"), "the empty segment").toBe(empty);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.filled-segment-color.variable",
      says: "--scp-filled-segment-color paints the filled segment",
      about: "variable --scp-filled-segment-color",
      fixture: progress({ style: { "--scp-filled-segment-color": olive } }),
      assert: ({ at }) => {
        expect(computed(at(filledSegment), "stroke"), "stroke").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.empty-segment-color.value",
      says: "emptySegmentColor paints the empty segment alone: a palette, one of its shades or any CSS colour",
      about: "prop emptySegmentColor",
      fixture: progress(),
      assert: ({ at, update }) => {
        const paint = () => computed(at(emptySegment), "stroke");
        const unset = paint();
        const filled = computed(at(filledSegment), "stroke");
        update({ emptySegmentColor: "red" });
        const red = paint();
        expect(red, "red").not.toBe(unset);
        update({ emptySegmentColor: "red.2" });
        expect(paint(), "red.2").not.toBe(red);
        update({ emptySegmentColor: salmon });
        expect(paint(), "a CSS colour").toBe(salmon);
        expect(computed(at(filledSegment), "stroke"), "the filled segment").toBe(filled);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.empty-segment-color.variable",
      says: "--scp-empty-segment-color paints the empty segment",
      about: "variable --scp-empty-segment-color",
      fixture: progress({ style: { "--scp-empty-segment-color": olive } }),
      assert: ({ at }) => {
        expect(computed(at(emptySegment), "stroke"), "stroke").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.transition-duration.value",
      says: "transitionDuration is the milliseconds a change of the filled segment takes, none unless given",
      about: "prop transitionDuration",
      fixture: progress(),
      assert: ({ at, update }) => {
        const durations = () =>
          new Set(computed(at(filledSegment), "transition-duration").split(", "));
        expect(durations(), "none given").toEqual(new Set(["0s"]));
        update({ transitionDuration: 400 });
        expect(durations(), "400").toEqual(new Set(["0.4s"]));
        update({ transitionDuration: 0 });
        expect(durations(), "0").toEqual(new Set(["0s"]));
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.transition-duration.variable",
      says: "--scp-transition-duration times the filled segment",
      about: "variable --scp-transition-duration",
      fixture: progress({ style: { "--scp-transition-duration": "250ms" } }),
      assert: ({ at }) => {
        expect(computed(at(filledSegment), "transition-duration"), "duration").toContain("0.25s");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.label.content",
      says: "label renders in the label part, 0 included, and there is no label part without one or for an empty string",
      about: "prop label",
      fixture: progress({ label: "test-label" }),
      assert: ({ root, at, all, update }) => {
        expect(at(label).textContent, "a string").toBe("test-label");
        update({ label: 0 });
        expect(at(label).textContent, "0").toBe("0");
        for (const empty of [undefined, ""]) {
          update({ label: empty });
          expect(all(label), `label ${String(empty)}`).toHaveLength(0);
          expect(root.textContent, `label ${String(empty)}`).toBe("");
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.label-position.place",
      says: "labelPosition puts the label at the flat edge of the half circle, the bottom when up and the top when down, or in the middle at center, and data-position and data-orientation name both",
      about: "prop labelPosition",
      fixture: progress(),
      assert: ({ root, at, update }) => {
        const named = () => attributes(at(label), "data-position", "data-orientation");
        expect(named(), "neither given").toEqual({
          "data-position": "bottom",
          "data-orientation": "up",
        });
        expect(edges(at(label), root).fromBottom, "at the bottom").toBe(0);
        update({ orientation: "down" });
        expect(named(), "down").toEqual({ "data-position": "bottom", "data-orientation": "down" });
        expect(edges(at(label), root).fromTop, "at the top").toBe(0);
        for (const orientation of ["up", "down"]) {
          update({ orientation, labelPosition: "center" });
          expect(named(), `center ${orientation}`).toEqual({
            "data-position": "center",
            "data-orientation": orientation,
          });
          expect(edges(at(label), root).offCentre, `center ${orientation}`).toBeCloseTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.root.role",
      says: "the root writes no role and no value attribute of its own, and takes the role, the name and the value a caller gives",
      about: "every part",
      fixture: progress(),
      assert: async ({ root, update, axe }) => {
        const said = () => attributes(root, "role", "aria-label", "aria-valuenow");
        expect(said(), "none given").toEqual({
          role: null,
          "aria-label": null,
          "aria-valuenow": null,
        });
        update({ role: "progressbar", "aria-label": "Storage", "aria-valuenow": 40 });
        expect(said(), "given").toEqual({
          role: "progressbar",
          "aria-label": "Storage",
          "aria-valuenow": "40",
        });
        expect(await axe(), "axe").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.unstyled.drawing",
      says: "unstyled drops the look and keeps the drawing: its size, how far it is filled and the colours the props give",
      about: "every part",
      fixture: progress({ unstyled: true, value: 50, filledSegmentColor: salmon }),
      assert: ({ root, at }) => {
        expect(computed(root, "position"), "the root").toBe("static");
        expect(computed(at(label), "position"), "the label").toBe("static");
        expect(at(svg).getAttribute("width"), "width").toBe("200");
        expect(offsetOf(at(filledSegment)), "filled").toBeCloseTo(halfCircle / 2, 2);
        expect(computed(at(filledSegment), "stroke"), "stroke").toBe(salmon);
      },
      status: "holds",
      decision: "Q439",
    },
    {
      id: "SemiCircleProgress.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: progress({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.root.others",
      says: "an attribute SemiCircleProgress does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: progress({ "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.root.id",
      says: 'id="spec-semi-circle-progress" lands on the root',
      about: "every part",
      fixture: progress({ id: "spec-semi-circle-progress" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-semi-circle-progress");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "SemiCircleProgress.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: progress({ ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies SemiCircleProgressEntry;
    })(),
    {
      id: "SemiCircleProgress.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: progress({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: progress({
        style: [
          (theme: unknown) => ({
            color: olive,
            "border-top-color": theme === undefined ? "" : olive,
          }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: progress(),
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
      id: "SemiCircleProgress.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: progress(),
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
      id: "SemiCircleProgress.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...progress({ lightHidden: true }),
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
      id: "SemiCircleProgress.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...progress({ darkHidden: true }),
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
    ...stylePropEntries<typeof reference>("SemiCircleProgress", progress()),
    {
      id: "SemiCircleProgress.mod.record",
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      about: "prop mod",
      fixture: progress({ mod: { test: true, test2: false } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.classes.object",
      says: "classes given { root } puts that class on the root",
      about: "every part",
      fixture: progress({ classes: { root: "test-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.styles.object",
      says: "styles given { root } puts its declarations on the root, over the root's own",
      about: "every part",
      fixture: progress({ styles: { root: { "font-size": "17px", position: "static" } } }),
      assert: ({ root }) => {
        expect(computed(root, "font-size"), "styles.root").toBe("17px");
        expect(computed(root, "position"), "styles.root over the root's own").toBe("static");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.theme.styles-function",
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      about: "every part",
      fixture: {
        ...progress({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                SemiCircleProgress: {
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
