import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionSpec, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "opened",
    "closedState",
    "size",
    "lineSize",
    "color",
    "transitionDuration",
    "transitionTimingFunction",
  ],
  parts: ["root", "burger"],
  variables: [
    "--burger-color",
    "--burger-size",
    "--burger-line-size",
    "--burger-transition-duration",
    "--burger-transition-timing-function",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const burger = (props: PropsOf<"Burger"> = {}) =>
  fixture("Burger", { "aria-label": "Menu", ...props });

const middle = { part: "burger" } as const;
const outerLines = ["::before", "::after"] as const;

const sizes = { xs: 12, sm: 18, md: 24, lg: 34, xl: 42 } as const;
const roomAroundTheLines = 8;

const linesOf = (element: HTMLElement) =>
  [undefined, ...outerLines].map((line) => getComputedStyle(element, line));

const ofEveryLine = (element: HTMLElement, property: string) => [
  ...new Set(linesOf(element).map((line) => line.getPropertyValue(property))),
];

const pixels = (style: CSSStyleDeclaration, property: string) =>
  Number.parseFloat(style.getPropertyValue(property));

const systemColor = (name: string) => {
  const probe = document.createElement("i");
  probe.style.color = name;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
};

const isPainted = (style: CSSStyleDeclaration) => style.backgroundColor !== "rgba(0, 0, 0, 0)";

const arrowOf = (element: HTMLElement) =>
  outerLines.map((line) => {
    const style = getComputedStyle(element, line);
    const [originX = 0, originY = 0] = style.transformOrigin.split(" ").map(Number.parseFloat);
    const [width, height, top] = ["width", "height", "top"].map((name) => pixels(style, name));
    const turned = new DOMMatrix(style.transform);
    const placed = (x: number, y: number) => {
      const point = turned.transformPoint({ x: x - originX, y: y - originY });
      return [point.x + originX, point.y + originY + top].map((length) => Math.round(length));
    };
    const edge = line === "::before" ? 0 : height;
    return { left: placed(0, edge), right: placed(width, edge) };
  });

const widerSpacing = { unbuilt: { theme: { spacing: { xs: "40px" } } } };

const setByAnApp = [
  ["--burger-color", olive, "background-color"],
  ["--burger-line-size", "5px", "height"],
  ["--burger-transition-duration", "0.7s", "transition-duration"],
  ["--burger-transition-timing-function", "linear", "transition-timing-function"],
] as const;

const seen: string[] = [];

export const burgerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Burger",
      reference,
      fixture: (props) => unbuilt("Burger", { "aria-label": "Menu", ...props }),
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Burger", (props) => ({
      ...unbuilt("Burger", { "aria-label": "Menu", ...props }),
      provider: widerSpacing,
    })),
    {
      id: "Burger.root.element",
      says: 'the root is a native button with type="button", which a given type replaces',
      about: "part root",
      fixture: fixture("Burger"),
      assert: ({ root, update }) => {
        expect(root.localName, "element").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        update({ type: "submit" });
        expect(root.getAttribute("type"), "a given type").toBe("submit");
      },
      status: "holds",
    },
    {
      id: "Burger.root.children",
      says: "children render inside the root after the lines",
      about: "part root",
      fixture: fixture("Burger", {}, "Menu"),
      assert: ({ root, at }) => {
        expect(root.textContent, "children").toBe("Menu");
        expect(root.firstElementChild, "the lines first").toBe(at(middle));
      },
      status: "holds",
    },
    {
      id: "Burger.accessibility.axe",
      says: "a Burger named by aria-label and one named by a VisuallyHidden child have no accessibility violation",
      about: "every part",
      fixture: burger(),
      assert: async ({ axe, beside }) => {
        beside(fixture("Burger", {}, [fixture("VisuallyHidden", {}, "Menu")]));
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Burger.events.handlers",
      says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
      about: "every part",
      fixture: burger({
        onFocus: () => seen.push("focus"),
        onClick: () => seen.push("click"),
        onBlur: () => seen.push("blur"),
      }),
      assert: ({ root }) => {
        seen.length = 0;
        root.focus();
        root.click();
        root.blur();
        expect(seen, "calls").toEqual(["focus", "click", "blur"]);
      },
      status: "holds",
    },
    {
      id: "Burger.disabled.native",
      says: "disabled is the native attribute: the root takes no focus and calls no onClick",
      about: "every part",
      fixture: burger({ disabled: true, onClick: () => seen.push("click") }),
      assert: ({ root }) => {
        seen.length = 0;
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        root.focus();
        root.click();
        expect(document.activeElement === root, "focus").toBe(false);
        expect(seen, "calls").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Burger.opened.data",
      says: "the burger part has data-opened only while opened is true",
      about: "prop opened",
      fixture: burger({ opened: true }),
      assert: ({ at, update }) => {
        expect(at(middle).hasAttribute("data-opened"), "opened").toBe(true);
        update({ opened: false });
        expect(at(middle).hasAttribute("data-opened"), "opened={false}").toBe(false);
        update({ opened: undefined });
        expect(at(middle).hasAttribute("data-opened"), "no opened").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Burger.opened.expanded",
      says: "aria-expanded says what opened is, is absent with no opened, and gives way to an aria-expanded given as a prop or in attributes, unless that is undefined or null",
      about: "prop opened",
      fixture: burger(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("aria-expanded"), "no opened").toBe(false);
        update({ opened: true });
        expect(root.getAttribute("aria-expanded"), "opened").toBe("true");
        update({ opened: false });
        expect(root.getAttribute("aria-expanded"), "opened={false}").toBe("false");
        update({ opened: true, "aria-expanded": "false" });
        expect(root.getAttribute("aria-expanded"), "a given one").toBe("false");
        for (const nothing of [undefined, null]) {
          update({ "aria-expanded": nothing });
          expect(root.getAttribute("aria-expanded"), String(nothing)).toBe("true");
        }
        update({ attributes: { root: { "aria-expanded": "false" } } });
        expect(root.getAttribute("aria-expanded"), "in attributes").toBe("false");
      },
      status: "holds",
    },
    {
      id: "Burger.closed-state.data",
      says: "the burger part names closedState in data-closed-state, x unless given, closed or opened",
      about: "prop closedState",
      fixture: burger(),
      assert: ({ at, update }) => {
        expect(at(middle).getAttribute("data-closed-state"), "not given").toBe("x");
        update({ closedState: "leftArrow" });
        expect(at(middle).getAttribute("data-closed-state"), "closed").toBe("leftArrow");
        update({ closedState: "rightArrow", opened: true });
        expect(at(middle).getAttribute("data-closed-state"), "opened").toBe("rightArrow");
      },
      status: "holds",
    },
    {
      id: "Burger.closed-state.arrow",
      says: "leftArrow and rightArrow keep the middle line while opened and turn the outer two into arms of half its length that meet at its left or right end, in both writing directions",
      about: "prop closedState",
      fixture: burger({ size: 60, lineSize: 4, transitionDuration: 0 }),
      assert: ({ root, at, update }) => {
        for (const dir of ["ltr", "rtl"] as const) {
          root.dir = dir;
          update({ closedState: "leftArrow", opened: false });
          expect(ofEveryLine(at(middle), "transform"), `${dir}: closed`).toEqual(["none"]);
          update({ opened: true });
          expect(linesOf(at(middle)).map(isPainted), `${dir}: painted`).toEqual([true, true, true]);
          expect(arrowOf(at(middle)), `${dir}: leftArrow`).toEqual([
            { left: [-2, 2], right: [19, -19] },
            { left: [-2, 2], right: [19, 23] },
          ]);
          update({ closedState: "rightArrow" });
          expect(linesOf(at(middle)).map(isPainted), `${dir}: painted`).toEqual([true, true, true]);
          expect(arrowOf(at(middle)), `${dir}: rightArrow`).toEqual([
            { left: [41, -19], right: [62, 2] },
            { left: [41, 23], right: [62, 2] },
          ]);
        }
      },
      status: "holds",
    },
    {
      id: "Burger.opened.cross",
      says: "while opened with closedState x, the middle line is not painted and the outer two cross at the middle, turned 45 degrees either way",
      about: "prop opened",
      fixture: burger({ transitionDuration: 0 }),
      assert: ({ at, update }) => {
        expect(linesOf(at(middle)).map(isPainted), "painted while closed").toEqual([
          true,
          true,
          true,
        ]);
        expect(ofEveryLine(at(middle), "transform"), "closed").toEqual(["none"]);
        update({ opened: true });
        expect(linesOf(at(middle)).map(isPainted), "painted while opened").toEqual([
          false,
          true,
          true,
        ]);
        const crossed = outerLines.map((line) => {
          const style = getComputedStyle(at(middle), line);
          const { a, b, f } = new DOMMatrix(style.transform);
          return {
            degrees: Math.round((Math.atan2(b, a) * 180) / Math.PI),
            top: Math.round(pixels(style, "top") + f),
          };
        });
        expect(crossed, "opened").toEqual([
          { degrees: 45, top: 0 },
          { degrees: -45, top: 0 },
        ]);
      },
      status: "holds",
    },
    {
      id: "Burger.size.scale",
      says: "size gives lines of 12, 18, 24, 34 and 42 pixels for xs to xl and 24 with none, a third of that apart and a twelfth of it high, in a button 8 pixels wider and higher",
      about: "prop size",
      fixture: burger(),
      assert: ({ root, at, update }) => {
        for (const [size, width] of [[undefined, sizes.md], ...Object.entries(sizes)] as const) {
          update({ size });
          const name = String(size);
          expect(ofEveryLine(at(middle), "width"), `${name}: width`).toEqual([`${width}px`]);
          for (const line of linesOf(at(middle))) {
            expect(pixels(line, "height"), `${name}: height`).toBeCloseTo(width / 12, 1);
          }
          expect(
            outerLines.map((line) => pixels(getComputedStyle(at(middle), line), "top")),
            `${name}: distance`,
          ).toEqual([-width / 3, width / 3].map((top) => expect.closeTo(top, 1)));
          const outer = root.getBoundingClientRect();
          expect([outer.width, outer.height], `${name}: button`).toEqual([
            width + roomAroundTheLines,
            width + roomAroundTheLines,
          ]);
          const drawn = at(middle).getBoundingClientRect();
          expect(drawn.left - outer.left, `${name}: centred across`).toBeCloseTo(
            roomAroundTheLines / 2,
            0,
          );
          expect(drawn.top + drawn.height / 2 - outer.top, `${name}: centred down`).toBeCloseTo(
            outer.height / 2,
            0,
          );
        }
      },
      status: "holds",
    },
    {
      id: "Burger.size.length",
      says: "size given a number is that many pixels, written in rem, and any CSS length is taken as it is",
      about: "variable --burger-size",
      fixture: burger({ size: 40 }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--burger-size"), "variable").toBe(pixelsInRem(40));
        expect(ofEveryLine(at(middle), "width"), "number").toEqual(["40px"]);
        update({ size: "3rem" });
        expect(ofEveryLine(at(middle), "width"), "length").toEqual(["48px"]);
      },
      status: "holds",
    },
    {
      id: "Burger.size.target",
      says: "a press takes effect 24 pixels across, though the xs button is drawn smaller",
      about: "prop size",
      fixture: burger({ size: "xs", m: 20 }),
      assert: ({ root }) => {
        const { left, top, width, height } = root.getBoundingClientRect();
        expect(width, "the drawn width").toBeLessThan(24);
        const middleOf = { x: left + width / 2, y: top + height / 2 };
        for (const [x, y] of [
          [-11.5, 0],
          [11.5, 0],
          [0, -11.5],
          [0, 11.5],
        ] as const) {
          expect(
            document.elementFromPoint(middleOf.x + x, middleOf.y + y),
            `${x}, ${y} from the middle`,
          ).toBe(root);
        }
      },
      status: "holds",
    },
    {
      id: "Burger.line-size.given",
      says: "lineSize sets the height of each line, in pixels for a number, and 0 counts as not given",
      about: "prop lineSize",
      fixture: burger({ lineSize: 4 }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--burger-line-size"), "variable").toBe(pixelsInRem(4));
        expect(ofEveryLine(at(middle), "height"), "number").toEqual(["4px"]);
        update({ lineSize: "0.5rem" });
        expect(ofEveryLine(at(middle), "height"), "length").toEqual(["8px"]);
        update({ lineSize: 0 });
        expect(ofEveryLine(at(middle), "height"), "0").toEqual(["2px"]);
      },
      status: "holds",
    },
    {
      id: "Burger.color.given",
      says: "color sets the colour of the lines, from a CSS colour or a palette's shade",
      about: "prop color",
      fixture: burger({ transitionDuration: 0 }),
      assert: ({ root, at, update }) => {
        const own = ofEveryLine(at(middle), "background-color");
        update({ color: olive });
        expect(computed(root, "--burger-color"), "variable").toBe(olive);
        expect(ofEveryLine(at(middle), "background-color"), "CSS colour").toEqual([olive]);
        update({ color: "red.8" });
        const shade = ofEveryLine(at(middle), "background-color");
        expect(shade, "a palette's shade on every line").toHaveLength(1);
        expect(shade, "a palette's shade").not.toEqual([olive]);
        update({ color: undefined });
        expect(ofEveryLine(at(middle), "background-color"), "no color").toEqual(own);
      },
      status: "holds",
    },
    {
      id: "Burger.transition.duration",
      says: "the lines turn in 250 milliseconds, or in transitionDuration, 0 included",
      about: "prop transitionDuration",
      fixture: burger(),
      assert: ({ root, at, update }) => {
        expect(ofEveryLine(at(middle), "transition-property"), "property").toEqual([
          "background-color, transform, transform-origin",
        ]);
        expect(ofEveryLine(at(middle), "transition-duration"), "not given").toEqual(["0.25s"]);
        update({ transitionDuration: 500 });
        expect(computed(root, "--burger-transition-duration"), "variable").toBe("500ms");
        expect(ofEveryLine(at(middle), "transition-duration"), "500").toEqual(["0.5s"]);
        update({ transitionDuration: 0 });
        expect(ofEveryLine(at(middle), "transition-duration"), "0").toEqual(["0s"]);
      },
      status: "holds",
    },
    {
      id: "Burger.transition.timing-function",
      says: "the lines turn with ease, or with transitionTimingFunction",
      about: "prop transitionTimingFunction",
      fixture: burger(),
      assert: ({ root, at, update }) => {
        expect(ofEveryLine(at(middle), "transition-timing-function"), "not given").toEqual([
          "ease",
        ]);
        update({ transitionTimingFunction: "linear" });
        expect(computed(root, "--burger-transition-timing-function"), "variable").toBe("linear");
        expect(ofEveryLine(at(middle), "transition-timing-function"), "linear").toEqual(["linear"]);
      },
      status: "holds",
    },
    {
      id: "Burger.transition.reduced-motion",
      says: "the lines change at once for a user who asks for reduced motion, whatever transitionDuration says",
      about: "prop transitionDuration",
      fixture: burger({ transitionDuration: 500 }),
      media: { reducedMotion: true },
      assert: ({ at }) => {
        expect(ofEveryLine(at(middle), "transition-property"), "property").toEqual(["none"]);
      },
      status: "holds",
    },
    {
      id: "Burger.root.display",
      says: "the lines stay in the middle of the button at their full width when display makes it a flex or a grid box, with more padding or a text beside them too",
      about: "part burger",
      fixture: burger(),
      assert: ({ root, at, update }) => {
        const fromTheTop = () =>
          at(middle).getBoundingClientRect().top - root.getBoundingClientRect().top;
        for (const display of ["flex", "inline-flex", "grid"]) {
          update({ display });
          expect(fromTheTop(), display).toBeCloseTo(15, 0);
          update({ display, p: "md" });
          expect(at(middle).getBoundingClientRect().width, `${display}: padding`).toBe(24);
          update({ p: undefined });
        }
        update({ display: "flex", children: "Main menu" });
        expect(at(middle).getBoundingClientRect().width, "beside a text").toBe(24);
      },
      status: "holds",
    },
    ...setByAnApp.map(
      ([variable, value, property]): FunctionSpec<typeof reference>["entries"][number] => ({
        id: `Burger.variables.${variable.slice("--burger-".length)}`,
        says: `${variable} given in the root's style reaches the ${property} of every line`,
        about: `variable ${variable}`,
        fixture: burger({ style: { [variable]: value } }),
        assert: ({ at }) => {
          expect(ofEveryLine(at(middle), property), property).toEqual([value]);
        },
        status: "holds",
      }),
    ),
    {
      id: "Burger.lines.forced-colors",
      says: "with forced colours the lines take the system's colour for the text of a button, but for the middle line of a cross, which stays hidden",
      about: "part burger",
      fixture: burger({ color: salmon, transitionDuration: 0 }),
      media: { forcedColors: true },
      assert: ({ at, update }) => {
        const text = systemColor("ButtonText");
        const painted = () => linesOf(at(middle)).map((line) => line.backgroundColor);
        expect(painted(), "closed").toEqual([text, text, text]);
        update({ opened: true });
        const [hidden, ...shown] = painted();
        expect(hidden, "the middle line of a cross").toMatch(/^rgba\(.*, 0\)$/);
        expect(shown, "a cross").toEqual([text, text]);
        update({ closedState: "leftArrow" });
        expect(painted(), "an arrow").toEqual([text, text, text]);
      },
      status: "holds",
    },
    {
      id: "Burger.unstyled.keeps",
      says: "unstyled drops the lines and keeps the button, the stable classes, data-opened and the variables that props set",
      about: "every part",
      fixture: burger({ unstyled: true, opened: true, size: 40, color: salmon }),
      assert: ({ root, at, classOf }) => {
        expect(at(middle).getBoundingClientRect().height, "the drawing").toBe(0);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(at(middle).hasAttribute("data-opened"), "data-opened").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the root's class").toBe(true);
        expect(computed(root, "--burger-size"), "--burger-size").toBe(pixelsInRem(40));
        expect(computed(root, "--burger-color"), "--burger-color").toBe(salmon);
      },
      status: "holds",
    },
  ],
};
