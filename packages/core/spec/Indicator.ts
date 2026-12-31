import { expect } from "vite-plus/test";
import { computed, computedAs, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "position",
    "offset",
    "inline",
    "size",
    "label",
    "radius",
    "color",
    "withBorder",
    "disabled",
    "processing",
    "zIndex",
    "autoContrast",
    "maxValue",
    "showZero",
  ],
  parts: ["root", "indicator"],
  variables: [
    "--indicator-color",
    "--indicator-text-color",
    "--indicator-size",
    "--indicator-radius",
    "--indicator-z-index",
    "--indicator-top",
    "--indicator-bottom",
    "--indicator-left",
    "--indicator-right",
    "--indicator-translate-x",
    "--indicator-translate-y",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type IndicatorEntry = FunctionEntry<typeof reference>;

const { olive, salmon } = testColours;

const target = unbuilt("Box", { w: 100, h: 60 });
const marked = (props: Props = {}) => unbuilt("Indicator", props, [target]);
const placed = (props: Props = {}) => marked({ w: 100, ...props });
const counted = (props: Props = {}) => marked({ label: 3, ...props });

const dot = { part: "indicator" } as const;

const sizeOf = (element: Element) =>
  ["min-width", "height"].map((property) => computed(element, property));

function centreIn(root: HTMLElement, indicator: Element) {
  const own = indicator.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  return {
    x: Math.round(own.x + own.width / 2 - box.x) + 0,
    y: Math.round(own.y + own.height / 2 - box.y) + 0,
  };
}

const blocks = { top: 0, middle: 30, bottom: 60 } as const;
const inlines = { start: 0, center: 50, end: 100 } as const;

const positions = Object.entries(blocks).flatMap(([block, y]) =>
  Object.entries(inlines).map(([inline, x]) => ({ position: `${block}-${inline}`, x, y })),
);

const pulseOf = (element: Element) => getComputedStyle(element, "::before");

const sides = ["top", "bottom", "left", "right"] as const;

export const indicatorSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Indicator",
      reference,
      fixture: counted,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Indicator", counted),
    {
      id: "Indicator.layout.element",
      says: "the root is a div as wide as its container that holds the indicator, then the children",
      about: "every part",
      fixture: counted(),
      assert: ({ root, at }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.firstElementChild, "first").toBe(at(dot));
        expect(root.childElementCount, "children").toBe(2);
        expect(computed(root, "display"), "display").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Indicator.position.places",
      says: "position puts the middle of the indicator on that corner, edge or centre of the root",
      about: "prop position",
      fixture: placed(),
      assert: ({ root, at, update }) => {
        expect(centreIn(root, at(dot)), "no position").toEqual({ x: 100, y: 0 });
        for (const { position, ...centre } of positions) {
          update({ position });
          expect(centreIn(root, at(dot)), position).toEqual(centre);
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.position.right-to-left",
      says: "in a right-to-left page start is the right side and end the left one",
      about: "prop position",
      fixture: placed({ dir: "rtl" }),
      assert: ({ root, at, update }) => {
        for (const { position, x, y } of positions) {
          update({ position });
          expect(centreIn(root, at(dot)), position).toEqual({ x: 100 - x, y });
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.offset.inwards",
      says: "offset moves the indicator inwards from its corner or edge, by one number or by x and y, and a negative one moves it outwards",
      about: "prop offset",
      fixture: placed({ offset: 8 }),
      assert: ({ root, at, update }) => {
        const centre = () => centreIn(root, at(dot));
        expect(centre(), "top-end").toEqual({ x: 92, y: 8 });
        update({ position: "bottom-start" });
        expect(centre(), "bottom-start").toEqual({ x: 8, y: 52 });
        update({ offset: { x: 5, y: 10 } });
        expect(centre(), "x and y").toEqual({ x: 5, y: 50 });
        update({ offset: -4 });
        expect(centre(), "negative").toEqual({ x: -4, y: 64 });
        update({ position: "middle-center", offset: 8 });
        expect(centre(), "the centre stays").toEqual({ x: 50, y: 30 });
      },
      status: "holds",
    },
    ...sides.map((side): IndicatorEntry => ({
      id: `Indicator.position.variable-${side}`,
      says: `--indicator-${side} given through vars wins over position`,
      about: `variable --indicator-${side}`,
      fixture: placed({
        position: side === "top" || side === "left" ? "top-start" : "bottom-end",
        vars: () => ({ root: { [`--indicator-${side}`]: "20px" } }),
      }),
      assert: ({ at }) => {
        expect(computed(at(dot), side), side).toBe("20px");
      },
      status: "holds",
    })),
    ...(["x", "y"] as const).map((axis): IndicatorEntry => ({
      id: `Indicator.position.variable-translate-${axis}`,
      says: `--indicator-translate-${axis} given through vars moves the indicator along ${axis} from its corner`,
      about: `variable --indicator-translate-${axis}`,
      fixture: placed({
        position: "top-start",
        size: 10,
        vars: () => ({ root: { [`--indicator-translate-${axis}`]: "0px" } }),
      }),
      assert: ({ root, at }) => {
        expect(centreIn(root, at(dot)), "its middle").toEqual({ x: 0, y: 0, [axis]: 5 });
      },
      status: "holds",
    })),
    {
      id: "Indicator.inline.width",
      says: "inline makes the root as wide as its children",
      about: "prop inline",
      fixture: marked({ inline: true }),
      assert: ({ root, update }) => {
        expect(root.offsetWidth, "inline").toBe(100);
        expect(root.getAttribute("data-inline"), "data-inline").toBe("");
        update({ inline: false });
        expect(computed(root, "display"), "not inline").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Indicator.size.unset",
      says: "the indicator is 10px high without a label and 20px with one, and at least as wide",
      about: "prop size",
      fixture: marked(),
      assert: ({ at, update }) => {
        expect(sizeOf(at(dot)), "a dot").toEqual(["10px", "10px"]);
        update({ label: 3 });
        expect(sizeOf(at(dot)), "a label").toEqual(["20px", "20px"]);
      },
      status: "holds",
    },
    {
      id: "Indicator.size.length",
      says: "size sets the height and the least width through --indicator-size, a long label makes the indicator wider, and vars wins over size",
      about: "variable --indicator-size",
      fixture: counted({ size: 30 }),
      assert: ({ at, update }) => {
        expect(sizeOf(at(dot)), "30").toEqual(["30px", "30px"]);
        update({ size: "2rem" });
        expect(sizeOf(at(dot)), "2rem").toEqual(["32px", "32px"]);
        update({ label: "a long label" });
        const { width, height } = at(dot).getBoundingClientRect();
        expect(width, "wider").toBeGreaterThan(height);
        update({ vars: () => ({ root: { "--indicator-size": "16px" } }) });
        expect(sizeOf(at(dot)), "vars").toEqual(["16px", "16px"]);
      },
      status: "holds",
    },
    {
      id: "Indicator.label.holds",
      says: "label shows in the indicator, 0 included, and an empty one leaves a dot",
      about: "prop label",
      fixture: counted(),
      assert: ({ root, at, update }) => {
        const shown = () => [
          at(dot).textContent,
          at(dot).hasAttribute("data-with-label"),
          root.hasAttribute("data-with-label"),
        ];
        expect(shown(), "3").toEqual(["3", true, true]);
        update({ label: 0 });
        expect(shown(), "0").toEqual(["0", true, true]);
        for (const label of [undefined, null, false, ""]) {
          update({ label });
          expect(shown(), JSON.stringify(label)).toEqual(["", false, false]);
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.max-value.plus",
      says: "a number over maxValue shows as maxValue and a plus sign, and the maximum, a lower number and text show as they are",
      about: "prop maxValue",
      fixture: counted({ maxValue: 99, label: 100 }),
      assert: ({ at, update }) => {
        expect(at(dot).textContent, "100").toBe("99+");
        for (const label of [99, 5, "100"]) {
          update({ label });
          expect(at(dot).textContent, JSON.stringify(label)).toBe(String(label));
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.show-zero.hides",
      says: "showZero={false} renders no indicator while label is 0, and one again when it is not",
      about: "prop showZero",
      fixture: counted({ showZero: false }),
      assert: ({ all, update }) => {
        for (const label of [0, "0"]) {
          update({ label });
          expect(all(dot), JSON.stringify(label)).toHaveLength(0);
        }
        for (const label of [1, undefined]) {
          update({ label });
          expect(all(dot), String(label)).toHaveLength(1);
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.disabled.hides",
      says: "disabled renders the children with no indicator, and leaves the same children in place",
      about: "prop disabled",
      fixture: counted(),
      assert: ({ root, all, update }) => {
        const child = root.lastElementChild;
        update({ disabled: true });
        expect(all(dot), "disabled").toHaveLength(0);
        expect(root.lastElementChild, "the children").toBe(child);
        update({ disabled: false });
        expect(all(dot), "enabled").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Indicator.disabled.label",
      says: "disabled never creates the label, so a page rendered on the server hydrates with nothing left over",
      about: "prop disabled",
      fixture: marked({ disabled: true }),
      assert: ({ root, update }) => {
        let created = 0;
        const label = () => {
          created += 1;
          return "3";
        };
        update({ label });
        expect(created, "disabled").toBe(0);
        expect(root.hasAttribute("data-with-label"), "data-with-label").toBe(false);
        update({ disabled: false });
        expect(root.textContent, "enabled").toBe("3");
        expect(created, "created once").toBe(1);
      },
      status: "holds",
    },
    {
      id: "Indicator.radius.scale",
      says: "the indicator is fully round, and radius gives it a step of the radius scale or a number of pixels, through --indicator-radius",
      about: "prop radius",
      fixture: counted(),
      assert: ({ root, at, update }) => {
        const corner = () => computed(at(dot), "border-top-left-radius");
        expect(corner(), "no radius").toBe("9999px");
        for (const [radius, length] of [...Object.entries(radiusLengths), [3, "3px"] as const]) {
          update({ radius });
          expect(corner(), String(radius)).toBe(length);
          expect(computedAs("width", computed(root, "--indicator-radius")), "variable").toBe(
            length,
          );
        }
      },
      status: "holds",
    },
    {
      id: "Indicator.radius.variable",
      says: "--indicator-radius given through vars wins over radius",
      about: "variable --indicator-radius",
      fixture: counted({
        radius: "xl",
        vars: () => ({ root: { "--indicator-radius": "3px" } }),
      }),
      assert: ({ at }) => {
        expect(computed(at(dot), "border-top-left-radius"), "the corners").toBe("3px");
      },
      status: "holds",
    },
    {
      id: "Indicator.color.unset",
      says: "with no color, or one that names no colour, the indicator is painted in the primary palette",
      about: "prop color",
      fixture: counted({ color: "primary" }),
      assert: ({ at, update }) => {
        const paint = () => computed(at(dot), "background-color");
        const primary = paint();
        for (const color of [undefined, "", "nope"]) {
          update({ color });
          expect(paint(), JSON.stringify(color)).toBe(primary);
        }
        update({ color: "red" });
        expect(paint(), "red").not.toBe(primary);
      },
      status: "holds",
    },
    {
      id: "Indicator.color.variables",
      says: "color paints the indicator through --indicator-color and leaves the children as they are, and vars wins over it",
      about: "variable --indicator-color",
      fixture: counted({ color: olive }),
      assert: ({ root, at, update }) => {
        const text = computed(root, "color");
        expect(computed(at(dot), "background-color"), "color").toBe(olive);
        update({ vars: () => ({ root: { "--indicator-color": salmon } }) });
        expect(computed(at(dot), "background-color"), "vars").toBe(salmon);
        expect(computed(root, "color"), "the children").toBe(text);
      },
      status: "holds",
    },
    {
      id: "Indicator.color.text",
      says: "--indicator-text-color given through vars sets the colour of the label",
      about: "variable --indicator-text-color",
      fixture: counted({ vars: () => ({ root: { "--indicator-text-color": salmon } }) }),
      assert: ({ at }) => {
        expect(computed(at(dot), "color"), "the label").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Indicator.auto-contrast.default",
      says: "autoContrast is on unless false is given: the label on yellow takes the colour autoContrast picks",
      about: "prop autoContrast",
      fixture: counted({ color: "yellow" }),
      assert: ({ at, update }) => {
        const unset = computed(at(dot), "color");
        update({ autoContrast: false });
        expect(computed(at(dot), "color"), "without autoContrast").not.toBe(unset);
        update({ autoContrast: true });
        expect(computed(at(dot), "color"), "with autoContrast").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Indicator.with-border.line",
      says: "withBorder draws a 2px line inside the indicator's size, and without it there is none",
      about: "prop withBorder",
      fixture: counted({ withBorder: true }),
      assert: ({ at, update }) => {
        expect(computed(at(dot), "border-top-width"), "on").toBe("2px");
        expect(computed(at(dot), "height"), "height").toBe("20px");
        update({ withBorder: false });
        expect(computed(at(dot), "border-top-width"), "off").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Indicator.with-border.circle",
      says: "a label of one digit is a circle with a border and without one, and the border does not widen a longer label",
      about: "prop withBorder",
      fixture: counted(),
      assert: ({ at, update }) => {
        const boxWith = (label: number, withBorder: boolean) => {
          update({ label, withBorder });
          const { width, height } = at(dot).getBoundingClientRect();
          return { width, height };
        };
        for (const digit of [1, 3, 8]) {
          for (const withBorder of [true, false]) {
            const box = boxWith(digit, withBorder);
            expect(box, `${digit}, withBorder ${withBorder}`).toEqual({ width: 20, height: 20 });
          }
        }
        expect(boxWith(420, true), "a longer label").toEqual(boxWith(420, false));
      },
      status: "holds",
    },
    {
      id: "Indicator.processing.pulse",
      says: "processing sends rings of the color out from behind the label",
      about: "prop processing",
      fixture: counted({ processing: true, color: olive }),
      assert: ({ at, update }) => {
        expect(pulseOf(at(dot)).backgroundColor, "its colour").toBe(olive);
        expect(pulseOf(at(dot)).animationName, "it moves").not.toBe("none");
        expect(pulseOf(at(dot)).zIndex, "behind the label").toBe("-1");
        update({ processing: false });
        expect(pulseOf(at(dot)).content, "off").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Indicator.processing.reduced-motion",
      says: "the rings stand still for a user who asks for reduced motion",
      about: "prop processing",
      fixture: counted({ processing: true }),
      media: { reducedMotion: true },
      assert: ({ at }) => {
        expect(pulseOf(at(dot)).animationName, "animation").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Indicator.z-index.value",
      says: "the indicator's z-index is 200, and zIndex sets another through --indicator-z-index",
      about: "prop zIndex",
      fixture: counted(),
      assert: ({ root, at, update }) => {
        expect(computed(at(dot), "z-index"), "no zIndex").toBe("200");
        update({ zIndex: 5 });
        expect(computed(at(dot), "z-index"), "5").toBe("5");
        expect(computed(root, "--indicator-z-index"), "the variable").toBe("5");
      },
      status: "holds",
    },
    {
      id: "Indicator.z-index.variable",
      says: "--indicator-z-index given through vars wins over zIndex",
      about: "variable --indicator-z-index",
      fixture: counted({ zIndex: 5, vars: () => ({ root: { "--indicator-z-index": "7" } }) }),
      assert: ({ at }) => {
        expect(computed(at(dot), "z-index"), "the z-index").toBe("7");
      },
      status: "holds",
    },
    {
      id: "Indicator.layout.nested",
      says: "an Indicator inside another keeps its own size, place and colour",
      about: "every part",
      fixture: unbuilt(
        "Indicator",
        { w: 100, size: 30, color: olive, position: "bottom-start", radius: 3 },
        [counted()],
      ),
      assert: ({ root, at }) => {
        const inner = root.lastElementChild?.firstElementChild as HTMLElement;
        expect(sizeOf(at(dot)), "the outer one").toEqual(["30px", "30px"]);
        expect(sizeOf(inner), "the size").toEqual(["20px", "20px"]);
        expect(centreIn(root, inner), "the place").toEqual({ x: 100, y: 0 });
        expect(computed(inner, "background-color"), "the colour").not.toBe(olive);
        expect(computed(inner, "border-top-left-radius"), "the corners").toBe("9999px");
      },
      status: "holds",
    },
  ],
};
