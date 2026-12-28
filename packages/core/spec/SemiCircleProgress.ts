import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  paletteNames,
  pixelsInRem,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionSpec, Node, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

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
    "withAria",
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

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...statuses } = layoutStatuses;

const progress = (props: Props = {}): Node<"SemiCircleProgress"> =>
  unbuilt("SemiCircleProgress", { value: 40, label: "40%", "aria-label": "Storage", ...props });

const still = (props: Props = {}) => progress({ transitionDuration: 0, ...props });

const svg = { part: "svg" } as const;
const emptySegment = { part: "emptySegment" } as const;
const filledSegment = { part: "filledSegment" } as const;
const label = { part: "label" } as const;

const attributes = (element: Element, ...names: string[]) =>
  Object.fromEntries(names.map((name) => [name, element.getAttribute(name)]));

const read = (element: Element) =>
  ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map((name) =>
    element.getAttribute(name),
  );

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
      says: "value fills that percentage of the half circle: the filled segment is offset by it on a circle of 200, and the empty segment by the half circle",
      about: "prop value",
      fixture: still({ value: 40 }),
      assert: ({ at, update }) => {
        expect(offsetOf(at(emptySegment)), "empty segment").toBe(100);
        for (const value of [0, 25, 40, 100]) {
          update({ value });
          expect(offsetOf(at(filledSegment)), `value ${value}`).toBe(value);
        }
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.value.ends",
      says: "both ends of each segment are round and fit the drawing: the filled segment covers its share and no more, and its touch of the flat edge does not show at the other end",
      about: "part filledSegment",
      fixture: still({ value: 40 }),
      assert: ({ at }) => {
        const filled = at(filledSegment);
        if (!(filled instanceof SVGCircleElement)) throw new Error("the segment is no circle");
        const [cx, cy, r] = [filled.cx, filled.cy, filled.r].map((each) => each.baseVal.value) as [
          number,
          number,
          number,
        ];
        const covers = (x: number, y: number) => filled.isPointInStroke(new DOMPoint(x, y));
        const coversShare = (share: number) =>
          covers(cx + r * Math.cos(Math.PI * share), cy - r * Math.sin(Math.PI * share));
        expect([0.01, 0.2, 0.39, 0.45, 0.99].map(coversShare), "along the arc").toEqual([
          true,
          true,
          true,
          false,
          false,
        ]);
        expect(covers(cx + r, cy + 4), "the round start").toBe(true);
        expect(covers(cx - r, cy + 4), "under the other end").toBe(false);
        for (const segment of [emptySegment, filledSegment]) {
          expect(computed(at(segment), "stroke-linecap"), segment.part).toBe("round");
        }
        expect({ top: cy - r - 6, bottom: cy + 6 }, "the drawing").toEqual({ top: 0, bottom: 100 });
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "SemiCircleProgress.value.clamp",
      says: "a value under 0 draws as 0, and one over 100 as 100",
      about: "prop value",
      fixture: still({ value: -10 }),
      assert: ({ at, update }) => {
        expect(offsetOf(at(filledSegment)), "-10").toBe(0);
        expect(computed(at(filledSegment), "stroke-opacity"), "-10").toBe("0");
        update({ value: 150 });
        expect(offsetOf(at(filledSegment)), "150").toBe(100);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.value.zero",
      says: "the filled segment is clear at 0, so no sliver of it shows, and opaque above 0",
      about: "part filledSegment",
      fixture: still({ value: 0 }),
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
            cy: "114",
            r: "108",
          });
        }
      },
      status: "holds",
      decision: "Q586",
    },
    {
      id: "SemiCircleProgress.size.change",
      says: "a new size or thickness draws at once with the same share filled, and moves nothing",
      about: "prop size",
      fixture: progress({ value: 40 }),
      assert: ({ at, update }) => {
        const filled = at(filledSegment);
        for (const props of [{ size: 280 }, { thickness: 28 }]) {
          update(props);
          computed(filled, "stroke-dashoffset");
          expect(filled.getAnimations(), JSON.stringify(props)).toEqual([]);
        }
      },
      status: "holds",
      decision: "Q589",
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
        expect(computedAs("width", computed(root, "--scp-thickness")), "no thickness").toBe("12px");
        update({ thickness: 20 });
        expect(drawn(), "20").toEqual(both("80", "20"));
        expect(computedAs("width", computed(root, "--scp-thickness")), "20").toBe("20px");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.thickness.limit",
      says: "a thickness over half the size is cut to half the size, which leaves the circle a radius of 0 and never a negative one, and --scp-thickness holds the cut",
      about: "prop thickness",
      fixture: progress({ size: 80, thickness: 60 }),
      assert: ({ root, at, update }) => {
        const drawn = () =>
          [emptySegment, filledSegment].map((segment) =>
            attributes(at(segment), "r", "stroke-width"),
          );
        const cut = { r: "0", "stroke-width": "40" };
        expect(drawn(), "60 of 80").toEqual([cut, cut]);
        expect(computed(root, "--scp-thickness"), "60 of 80").toBe(pixelsInRem(40));
        update({ size: 200 });
        expect(attributes(at(emptySegment), "r", "stroke-width"), "60 of 200").toEqual({
          r: "40",
          "stroke-width": "60",
        });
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
      fixture: still(),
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
      says: "transitionDuration is the milliseconds a change of the filled segment takes, 300 unless given, and 0 shows it at once",
      about: "prop transitionDuration",
      fixture: progress(),
      assert: ({ at, update }) => {
        const durations = () =>
          new Set(computed(at(filledSegment), "transition-duration").split(", "));
        expect(durations(), "none given").toEqual(new Set(["0.3s"]));
        update({ transitionDuration: 400 });
        expect(durations(), "400").toEqual(new Set(["0.4s"]));
        update({ transitionDuration: 0 });
        expect(durations(), "0").toEqual(new Set(["0s"]));
      },
      status: "holds",
      decision: "Q589",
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
      id: "SemiCircleProgress.aria.value",
      says: "the root is a progressbar from 0 to 100 at value, read as that many percent, and takes a name",
      about: "prop withAria",
      fixture: progress(),
      assert: async ({ root, update, axe }) => {
        expect(read(root), "40").toEqual(["progressbar", "0", "100", "40", "40%"]);
        expect(root.getAttribute("aria-label"), "its name").toBe("Storage");
        expect(await axe(), "axe").toEqual([]);
        update({ value: 70 });
        expect(read(root), "70").toEqual(["progressbar", "0", "100", "70", "70%"]);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.aria.drawing",
      says: "the drawing is hidden from assistive technology, whatever withAria is",
      about: "part svg",
      fixture: progress(),
      assert: ({ at, update }) => {
        expect(at(svg).getAttribute("aria-hidden"), "by default").toBe("true");
        update({ withAria: false });
        expect(at(svg).getAttribute("aria-hidden"), "without withAria").toBe("true");
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.aria.out-of-range",
      says: "a value under 0 is read as 0, and one over 100 as 100",
      about: "prop value",
      fixture: progress({ value: -10 }),
      assert: ({ root, update }) => {
        expect(read(root), "-10").toEqual(["progressbar", "0", "100", "0", "0%"]);
        update({ value: 150 });
        expect(read(root), "150").toEqual(["progressbar", "0", "100", "100", "100%"]);
      },
      status: "holds",
    },
    {
      id: "SemiCircleProgress.aria.given",
      says: "a role and an aria-valuenow given to the root do not replace its own and an aria-valuetext does, and with withAria={false} the root has only what it is given",
      about: "prop withAria",
      fixture: progress({ role: "meter", "aria-valuenow": 7, "aria-valuetext": "seven" }),
      assert: ({ root, update }) => {
        expect(read(root), "with").toEqual(["progressbar", "0", "100", "40", "seven"]);
        update({ withAria: false });
        expect(read(root), "without").toEqual(["meter", null, null, "7", "seven"]);
        update({ role: undefined, "aria-valuenow": undefined, "aria-valuetext": undefined });
        expect(read(root), "nothing given").toEqual([null, null, null, null, null]);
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
        expect(offsetOf(at(filledSegment)), "filled").toBe(50);
        expect(computed(at(filledSegment), "stroke"), "stroke").toBe(salmon);
      },
      status: "holds",
      decision: "Q439",
    },
    ...rootPromises<typeof reference>("SemiCircleProgress", progress),
  ],
};
