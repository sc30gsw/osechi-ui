import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, sharedSuite, stylePropCases } from "#/spec/shared.ts";
import { memberSuite, onMember, outsideItsRoot, rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "enabled",
    "constrainToViewport",
    "constrainOffset",
    "dragHandleSelector",
    "excludeDragHandleSelector",
    "axis",
    "initialPosition",
    "onPositionChange",
    "onDragStart",
    "onDragEnd",
    "setPositionRef",
    "withinPortal",
    "portalProps",
    "zIndex",
    "dimensions",
    "onSizeChange",
    "onResizeStart",
    "onResizeEnd",
    "shadow",
    "radius",
    "withBorder",
    "component",
    "children",
  ],
  parts: ["root"],
  variables: [
    "--floating-window-z-index",
    "--floating-window-width",
    "--floating-window-height",
    "--floating-window-min-width",
    "--floating-window-max-width",
    "--floating-window-min-height",
    "--floating-window-max-height",
  ],
  exports: ["FloatingWindow.ResizeHandle"],
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const holds = { status: "holds" } as const;

const at = { top: 40, left: 40 };
const dimensions = {
  initialWidth: 200,
  minWidth: 100,
  maxWidth: 300,
  initialHeight: 150,
  minHeight: 80,
  maxHeight: 300,
};

const handle = (props: Props = {}): Node<"FloatingWindowResizeHandle"> =>
  unbuilt("FloatingWindowResizeHandle", props);

const grip = { of: "FloatingWindowResizeHandle", part: "root" } as const;

const floating = (
  props: Props = {},
  children: Node<"FloatingWindow">["children"] = "Content",
): Node<"FloatingWindow"> =>
  unbuilt("FloatingWindow", { withinPortal: false, initialPosition: at, ...props }, children);

const resizable = (props: Props = {}, onTheHandle: Props = {}) =>
  floating({ dimensions, ...props }, [handle(onTheHandle)]);

const settled = () => new Promise((resolve) => setTimeout(resolve));

const placeOf = async (root: Element) => {
  await settled();
  const { left, top } = root.getBoundingClientRect();
  return [left, top];
};

const sizeOf = (root: Element) => {
  const { width, height } = root.getBoundingClientRect();
  return [width, height];
};

const viewport = () => {
  const { clientWidth, clientHeight } = document.documentElement;
  return { width: clientWidth, height: clientHeight };
};

const mouse = (on: EventTarget, type: string, clientX: number, clientY: number, button = 0) =>
  on.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      button,
      clientX,
      clientY,
    }),
  );

function dragBy(on: Element, x: number, y: number) {
  const { left, top } = on.getBoundingClientRect();
  const [fromX, fromY] = [left + 5, top + 5];
  mouse(on, "mousedown", fromX, fromY);
  mouse(document, "mousemove", fromX + x, fromY + y);
  mouse(document, "mouseup", fromX + x, fromY + y);
}

const point = (
  on: EventTarget,
  type: string,
  [clientX, clientY]: readonly [number, number],
  init: PointerEventInit = {},
) =>
  on.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX,
      clientY,
      ...init,
    }),
  );

function pressKey(on: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  on.dispatchEvent(event);
  return event.defaultPrevented;
}

const measured = () =>
  new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve))),
  );

const heard: unknown[] = [];

const hears = (name: string) => (given?: unknown) => {
  heard.push(given === undefined ? name : [name, given]);
};

const heardSince = (run: () => void) => {
  heard.length = 0;
  run();
  return heard.splice(0);
};

const gripOf = ({ at: find }: Pick<Rendered, "at">) => find(grip);

const ariaOf = (element: Element, names: readonly string[]) =>
  names.map((name) => element.getAttribute(`aria-${name}`));

const shared = memberSuite({
  component: "FloatingWindowResizeHandle",
  id: (area) => `FloatingWindow.resize-handle.${area.replace(".", "-")}`,
  reference: { props: [], parts: ["root"], variables: [], exports: [], polymorphic: false },
  fixture: (props) => resizable({}, props),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).map((entry) => onMember("FloatingWindowResizeHandle", ["FloatingWindowResizeHandle"], entry));

const positionProps = "FloatingWindow.style-props.position";

const sidesOfThePlace: readonly string[] = ["top", "left", "bottom", "right", "inset"];

const placement: readonly Entry[] = [
  {
    ...holds,
    id: positionProps,
    says: "the style props pos, display and flex each change their properties on the root, and a side given once the window is placed does not move it",
    about: "every part",
    fixture: floating(),
    assert: async (rendered) => {
      expectStyleProps(
        rendered,
        stylePropCases.filter(
          ([prop, , properties]) =>
            !sidesOfThePlace.includes(prop) &&
            ["position", "display", "flex-basis"].some((property) => properties.includes(property)),
        ),
      );
      rendered.update({ top: 1, left: 2 });
      expect(await placeOf(rendered.root), "the place").toEqual([40, 40]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.root.children",
    says: "children render inside the root, a div with the group role that Tab reaches",
    about: "prop children",
    fixture: floating(),
    assert: ({ root }) => {
      expect(root.localName, "root tag").toBe("div");
      expect(root.textContent, "children").toBe("Content");
      expect([root.getAttribute("role"), root.tabIndex], "role and tab stop").toEqual(["group", 0]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.root.component",
    says: "component renders another element, which keeps its own role",
    about: "prop component",
    fixture: floating({ component: "section" }),
    assert: ({ root }) => {
      expect([root.localName, root.getAttribute("role")]).toEqual(["section", null]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.root.surface",
    says: "the root is a surface with the shadow of a floating layer and no border",
    about: "part root",
    fixture: floating(),
    assert: ({ root }) => {
      expect(computed(root, "position"), "position").toBe("fixed");
      expect(computed(root, "box-shadow"), "shadow at rest").not.toBe("none");
      expect(computed(root, "border-top-style"), "border at rest").toBe("none");
    },
  },
  ...(["shadow", "radius", "withBorder"] as const).map((prop): Entry => ({
    ...holds,
    id: `FloatingWindow.surface.${prop.toLowerCase()}`,
    says: `${prop} reaches the surface`,
    about: `prop ${prop}`,
    fixture: floating({ shadow: "1px 1px 0 red", radius: 3, withBorder: true }),
    assert: ({ root }) => {
      const read = {
        shadow: [computed(root, "box-shadow"), "rgb(255, 0, 0) 1px 1px 0px 0px"],
        radius: [computed(root, "border-top-left-radius"), "3px"],
        withBorder: [computed(root, "border-top-width"), "1px"],
      } as const;
      expect(read[prop][0]).toBe(read[prop][1]);
    },
  })),
  {
    ...holds,
    id: "FloatingWindow.position.initial",
    says: "initialPosition places the window from the sides of the viewport, left over right and top over bottom, and a later change does not move it",
    about: "prop initialPosition",
    fixture: floating({ w: 100, h: 50, initialPosition: { bottom: 10, right: 20 } }),
    assert: async ({ root, update }) => {
      const { width, height } = viewport();
      expect(await placeOf(root), "from the far sides").toEqual([width - 120, height - 60]);
      update({ initialPosition: { top: 5, left: 5 } });
      expect(await placeOf(root), "after a change").toEqual([width - 120, height - 60]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.position.styles",
    says: "with no initialPosition the window starts where its style props put it",
    about: "prop initialPosition",
    fixture: unbuilt(
      "FloatingWindow",
      { withinPortal: false, w: 100, h: 50, bottom: 30, right: 40 },
      "Content",
    ),
    assert: async ({ root }) => {
      const { width, height } = viewport();
      expect(await placeOf(root)).toEqual([width - 140, height - 80]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.position.told",
    says: "onPositionChange gets the place at the start, at each move of a drag and at each arrow key",
    about: "prop onPositionChange",
    fixture: floating({ onPositionChange: hears("moved") }),
    assert: ({ root }) => {
      expect(heard.splice(0), "at the start").toEqual([["moved", { x: 40, y: 40 }]]);
      expect(
        heardSince(() => dragBy(root, 30, 20)),
        "a drag",
      ).toEqual([["moved", { x: 70, y: 60 }]]);
      expect(
        heardSince(() => pressKey(root, "ArrowRight")),
        "a key",
      ).toEqual([["moved", { x: 80, y: 60 }]]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.position.set",
    says: "setPositionRef is given a function that moves the window, and an edge left out keeps its place",
    about: "prop setPositionRef",
    fixture: floating({
      setPositionRef: (setPosition: unknown) => {
        heard.length = 0;
        heard.push(setPosition);
      },
    }),
    assert: async ({ root }) => {
      const [setPosition] = heard.splice(0);
      Reflect.apply(Object(setPosition), undefined, [{ top: 90 }]);
      expect(await placeOf(root)).toEqual([40, 90]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.position.set-early",
    says: "calls of setPosition before the portal has mounted the window place it, the last one of an axis over the others, and an edge that none gives stays as initialPosition puts it",
    about: "prop setPositionRef",
    fixture: fixture("Box", {}, "Stand"),
    assert: async ({ beside, classOf }) => {
      const setPositionRef = (setPosition: unknown) => {
        for (const left of [90, 100]) Reflect.apply(Object(setPosition), undefined, [{ left }]);
      };
      beside(floating({ withinPortal: true, setPositionRef }));
      const root = document.querySelector(`.${classOf({ of: "FloatingWindow", part: "root" })}`);
      expect(await placeOf(root as Element)).toEqual([100, 40]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.keys.move",
    says: "an arrow key moves the focused window by 10 pixels and by 50 with Shift, and a key inside its content moves nothing",
    about: "prop enabled",
    fixture: floating({}, [handle()]),
    assert: async (rendered) => {
      const { root } = rendered;
      pressKey(root, "ArrowRight");
      expect(await placeOf(root), "right").toEqual([50, 40]);
      pressKey(root, "ArrowDown", { shiftKey: true });
      expect(await placeOf(root), "down with Shift").toEqual([50, 90]);
      pressKey(gripOf(rendered), "ArrowLeft");
      expect(await placeOf(root), "inside").toEqual([50, 90]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.enabled.off",
    says: "enabled={false} takes the window out of the tab order and leaves a press and the arrow keys without effect",
    about: "prop enabled",
    fixture: floating({ enabled: false }),
    assert: async ({ root, update }) => {
      expect(root.hasAttribute("tabindex"), "tab stop").toBe(false);
      dragBy(root, 30, 20);
      pressKey(root, "ArrowRight");
      expect(await placeOf(root), "off").toEqual([40, 40]);
      update({ enabled: true });
      dragBy(root, 30, 20);
      expect(await placeOf(root), "on").toEqual([70, 60]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.axis.one",
    says: "axis holds a drag and the arrow keys to one axis",
    about: "prop axis",
    fixture: floating({ axis: "x" }),
    assert: async ({ root, update }) => {
      dragBy(root, 30, 20);
      pressKey(root, "ArrowDown");
      expect(await placeOf(root), "x").toEqual([70, 40]);
      update({ axis: "y" });
      dragBy(root, 30, 20);
      expect(await placeOf(root), "y").toEqual([70, 60]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.constrain.viewport",
    says: "the window stays inside the viewport, and constrainToViewport={false} lets it leave",
    about: "prop constrainToViewport",
    fixture: floating(),
    assert: async ({ root, update }) => {
      dragBy(root, -500, -500);
      expect(await placeOf(root), "kept").toEqual([0, 0]);
      update({ constrainToViewport: false });
      dragBy(root, -50, -30);
      expect(await placeOf(root), "free").toEqual([-50, -30]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.constrain.offset",
    says: "constrainOffset keeps the window that far from each side of the viewport",
    about: "prop constrainOffset",
    fixture: floating({ constrainOffset: 20, w: 100, h: 50 }),
    assert: async ({ root }) => {
      const { width, height } = viewport();
      dragBy(root, -500, -500);
      expect(await placeOf(root), "near sides").toEqual([20, 20]);
      dragBy(root, 5000, 5000);
      expect(await placeOf(root), "far sides").toEqual([width - 120, height - 70]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.drag.handle",
    says: "with dragHandleSelector only the part it names drags the window",
    about: "prop dragHandleSelector",
    fixture: floating({ dragHandleSelector: "#grab" }, [
      unbuilt("Box", { id: "grab" }, "Title"),
      unbuilt("Box", { id: "body" }, "Body"),
    ]),
    assert: async ({ root }) => {
      const inside = (selector: string) => root.querySelector(selector) as Element;
      dragBy(inside("#body"), 30, 20);
      expect(await placeOf(root), "elsewhere").toEqual([40, 40]);
      dragBy(inside("#grab"), 30, 20);
      expect(await placeOf(root), "by the handle").toEqual([70, 60]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.drag.excluded",
    says: "a part that excludeDragHandleSelector names does not drag the window, and neither does a resize handle beside it",
    about: "prop excludeDragHandleSelector",
    fixture: floating({ excludeDragHandleSelector: "#field" }, [
      unbuilt("Box", { id: "field" }, "Field"),
      unbuilt("Box", { id: "body" }, "Body"),
      handle(),
    ]),
    assert: async (rendered) => {
      const { root, update } = rendered;
      const inside = (selector: string) => root.querySelector(selector) as Element;
      dragBy(inside("#field"), 30, 20);
      dragBy(gripOf(rendered), 30, 20);
      expect(await placeOf(root), "excluded").toEqual([40, 40]);
      update({ excludeDragHandleSelector: undefined });
      dragBy(gripOf(rendered), 30, 20);
      expect(await placeOf(root), "the resize handle alone").toEqual([40, 40]);
      dragBy(inside("#field"), 30, 20);
      expect(await placeOf(root), "no longer excluded").toEqual([70, 60]);
    },
  },
  ...(["onDragStart", "onDragEnd"] as const).map((prop): Entry => ({
    ...holds,
    id: `FloatingWindow.drag.${prop === "onDragStart" ? "start" : "end"}`,
    says: `${prop} runs once for a drag, and data-dragging is on the root while it lasts`,
    about: `prop ${prop}`,
    fixture: floating({ [prop]: hears(prop) }),
    assert: ({ root }) => {
      const told = (run: () => void) => heardSince(run).filter((each) => each === prop).length;
      const start = told(() => mouse(root, "mousedown", 50, 50));
      expect(root.hasAttribute("data-dragging"), "held").toBe(true);
      const end = told(() => mouse(document, "mouseup", 50, 50));
      expect(root.hasAttribute("data-dragging"), "let go").toBe(false);
      expect([start, end]).toEqual(prop === "onDragStart" ? [1, 0] : [0, 1]);
    },
  })),
  {
    ...holds,
    id: "FloatingWindow.drag.looks-draggable",
    says: "a window that a press anywhere drags shows a bar at its top, and one that stays or has drag handles of its own shows none",
    about: "prop dragHandleSelector",
    fixture: floating(),
    assert: ({ root, update }) => {
      const barOf = () => getComputedStyle(root, "::before").content;
      expect(barOf(), "the whole window").toBe('""');
      update({ enabled: false });
      expect(barOf(), "it stays").toBe("none");
      update({ enabled: true, dragHandleSelector: "#field" });
      expect(barOf(), "a handle of its own").toBe("none");
      update({ dragHandleSelector: "" });
      expect(barOf(), "an empty selector").toBe('""');
    },
  },
  {
    ...holds,
    id: "FloatingWindow.drag.bar-room",
    says: "the content of a window that shows the bar starts below it, p sets that room instead, and a window without the bar has none",
    about: "part root",
    fixture: floating({}, [unbuilt("Box", { id: "body" }, "Body")]),
    assert: ({ root, update }) => {
      const roomAtTheTop = () =>
        (root.querySelector("#body") as Element).getBoundingClientRect().top -
        root.getBoundingClientRect().top;
      const bar = getComputedStyle(root, "::before");
      const barEnd = Number.parseFloat(bar.top) + Number.parseFloat(bar.height);
      expect(barEnd, "the bar").toBeGreaterThan(0);
      expect(roomAtTheTop(), "below the bar").toBeGreaterThanOrEqual(barEnd);
      update({ p: 3 });
      expect(roomAtTheTop(), "p").toBe(3);
      update({ p: undefined, dragHandleSelector: "#body" });
      expect(roomAtTheTop(), "a handle of its own").toBe(0);
      update({ dragHandleSelector: undefined, enabled: false });
      expect(roomAtTheTop(), "it stays").toBe(0);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.grip-by-side",
    says: "the grip draws the sides that it changes",
    about: "export FloatingWindow.ResizeHandle",
    fixture: floating({ dimensions }, [handle()]),
    assert: (rendered) => {
      const drawn = () => {
        const { borderBottomStyle, borderRightStyle } = getComputedStyle(
          gripOf(rendered),
          "::after",
        );
        return [borderRightStyle, borderBottomStyle];
      };
      expect(drawn(), "both").toEqual(["solid", "solid"]);
      rendered.update({ dimensions: { minWidth: 100 } });
      expect(drawn(), "the width").toEqual(["solid", "none"]);
      rendered.update({ dimensions: { minHeight: 80 } });
      expect(drawn(), "the height").toEqual(["none", "solid"]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.z-index.value",
    says: "zIndex is 400 unless it is given, and is written as given",
    about: "prop zIndex",
    fixture: floating(),
    assert: ({ root, update }) => {
      expect(computed(root, "z-index"), "default").toBe("400");
      update({ zIndex: 7 });
      expect(computed(root, "z-index"), "7").toBe("7");
    },
  },
  {
    ...holds,
    id: "FloatingWindow.portal.in-place",
    says: "the window renders in a portal unless withinPortal is false",
    about: "prop withinPortal",
    fixture: fixture("Box", { id: "stand" }, "Stand"),
    assert: ({ beside, container, classOf }) => {
      const root = `.${classOf({ of: "FloatingWindow", part: "root" })}`;
      const given = floating({ withinPortal: undefined, portalProps: { reuseTargetNode: false } });
      const { update } = beside(given);
      expect(document.querySelectorAll(root).length, "on the page").toBe(1);
      expect(container.querySelector(root), "where it is written").toBeNull();
      update({ withinPortal: false });
      expect(container.querySelector(root), "in place").not.toBeNull();
    },
  },
  {
    ...holds,
    id: "FloatingWindow.portal.props",
    says: "portalProps reach the portal",
    about: "prop portalProps",
    fixture: fixture("Box", { id: "stand" }, "Stand"),
    assert: ({ beside, classOf }) => {
      const root = `.${classOf({ of: "FloatingWindow", part: "root" })}`;
      beside(floating({ withinPortal: true, portalProps: { target: "#stand" } }));
      expect(document.querySelector(`#stand ${root}`)).not.toBeNull();
    },
  },
];

const bounds = {
  "--floating-window-width": "width",
  "--floating-window-height": "height",
  "--floating-window-min-width": "min-width",
  "--floating-window-max-width": "max-width",
  "--floating-window-min-height": "min-height",
  "--floating-window-max-height": "max-height",
} as const;

const variables: readonly Entry[] = [
  {
    ...holds,
    id: "FloatingWindow.variables.z-index",
    says: "--floating-window-z-index from vars is the root's z-index",
    about: "variable --floating-window-z-index",
    fixture: floating({ vars: () => ({ root: { "--floating-window-z-index": "9" } }) }),
    assert: ({ root }) => expect(computed(root, "z-index")).toBe("9"),
  },
  ...(Object.keys(bounds) as (keyof typeof bounds)[]).map((variable): Entry => ({
    ...holds,
    id: `FloatingWindow.variables.${bounds[variable]}`,
    says: `${variable} from vars is the root's ${bounds[variable]}`,
    about: `variable ${variable}`,
    fixture: floating({ vars: () => ({ root: { [variable]: "123px" } }) }),
    assert: ({ root }) => expect(computed(root, bounds[variable])).toBe("123px"),
  })),
];

type KeyCase = readonly [key: string, size: readonly [width: number, height: number]];

const keys: readonly KeyCase[] = [
  ["ArrowRight", [210, 150]],
  ["ArrowDown", [210, 160]],
  ["ArrowLeft", [200, 160]],
  ["ArrowUp", [200, 150]],
  ["End", [300, 300]],
  ["ArrowRight", [300, 300]],
  ["Home", [100, 80]],
  ["ArrowUp", [100, 80]],
];

const resizing: readonly Entry[] = [
  {
    ...holds,
    id: "FloatingWindow.dimensions.initial",
    says: "dimensions gives the window its size at the start, inside its limits",
    about: "prop dimensions",
    fixture: floating({ dimensions: { ...dimensions, initialHeight: 900 } }),
    assert: ({ root }) => expect(sizeOf(root)).toEqual([200, 300]),
  },
  {
    ...holds,
    id: "FloatingWindow.dimensions.limits",
    says: "limits with no size at the start hold the size of the content, and a later change of them holds a resized window",
    about: "prop dimensions",
    fixture: resizable({ dimensions: { minWidth: 300, maxHeight: 40 }, p: 0 }),
    assert: (rendered) => {
      expect(sizeOf(rendered.root)[0], "the least width").toBe(300);
      pressKey(gripOf(rendered), "ArrowRight");
      expect(sizeOf(rendered.root)[0], "resized").toBe(310);
      rendered.update({ dimensions: { maxWidth: 250 } });
      expect(sizeOf(rendered.root)[0], "another limit").toBe(250);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.dimensions.height-limits",
    says: "minHeight makes a window taller than its content, and maxHeight makes it lower",
    about: "prop dimensions",
    fixture: floating({ dimensions: { minHeight: 200 }, p: 0 }, [
      fixture("Box", { h: 90 }, "Content"),
    ]),
    assert: ({ root, update }) => {
      expect(sizeOf(root)[1], "the least height").toBe(200);
      update({ dimensions: { maxHeight: 40 } });
      expect(sizeOf(root)[1], "the greatest height").toBe(40);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.dimensions.null",
    says: "a limit of null is no limit, and dimensions of nulls alone leave the handle nothing to resize",
    about: "prop dimensions",
    fixture: resizable({ dimensions: { initialWidth: 200, minWidth: null, maxWidth: null } }),
    assert: (rendered) => {
      pressKey(gripOf(rendered), "ArrowRight");
      expect(sizeOf(rendered.root)[0], "resized").toBe(210);
      rendered.update({ dimensions: { minWidth: null, maxHeight: null } });
      expect(gripOf(rendered).hasAttribute("tabindex"), "tab stop").toBe(false);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.drag",
    says: "a drag of the handle resizes the window with the pointer inside its limits, leaves it where it is and tells onSizeChange each size",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({ onSizeChange: hears("size") }),
    assert: async (rendered) => {
      const { root } = rendered;
      const told = heardSince(() => {
        point(gripOf(rendered), "pointerdown", [230, 180]);
        point(document, "pointermove", [280, 220]);
        point(document, "pointermove", [2000, 2000]);
        point(document, "pointermove", [-2000, -2000]);
        point(document, "pointerup", [-2000, -2000]);
      });
      expect(told, "told").toEqual([
        ["size", { width: 250, height: 190 }],
        ["size", { width: 300, height: 300 }],
        ["size", { width: 100, height: 80 }],
      ]);
      expect(sizeOf(root), "size").toEqual([100, 80]);
      expect(await placeOf(root), "place").toEqual([40, 40]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.keys",
    says: "an arrow key resizes the window by 10 pixels, Home makes it as small as its limits let it and End as large, and each tells onSizeChange",
    about: "prop onSizeChange",
    fixture: resizable({
      onSizeChange: hears("size"),
      onResizeStart: hears("start"),
      onResizeEnd: hears("end"),
    }),
    assert: (rendered) => {
      for (const [key, [width, height]] of keys) {
        const told = heardSince(() => {
          expect(pressKey(gripOf(rendered), key), `${key} is taken`).toBe(true);
        });
        expect(told, key).toEqual([["size", { width, height }]]);
      }
      expect(
        heardSince(() => pressKey(gripOf(rendered), "Enter")),
        "Enter",
      ).toEqual([]);
      expect(pressKey(gripOf(rendered), "ArrowLeft", { altKey: true }), "with Alt").toBe(false);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.unstyled-touch",
    says: "a finger on an unstyled handle resizes and does not scroll the page",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({}, { unstyled: true }),
    assert: (rendered) => expect(computed(gripOf(rendered), "touch-action")).toBe("none"),
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.unstyled-window",
    says: "an unstyled window with padding resizes by the size it shows, inside its limits",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({ unstyled: true, w: 200, p: 20 }),
    assert: (rendered) => {
      const keyed = (key: string) => {
        const [before = 0] = sizeOf(rendered.root);
        pressKey(gripOf(rendered), key);
        const [after = 0] = sizeOf(rendered.root);
        return { after, by: after - before };
      };
      expect(keyed("ArrowRight").by, "a key").toBe(10);
      expect(keyed("End").after, "the greatest width").toBe(300);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.one-side",
    says: "with limits of the width alone, the handle changes the width only and the height follows the content",
    about: "prop dimensions",
    fixture: floating({ dimensions: { initialWidth: 200 } }, [
      fixture("Box", {}, "Text that wraps once the window is narrow"),
      handle(),
    ]),
    assert: (rendered) => {
      const [, before = 0] = sizeOf(rendered.root);
      expect(pressKey(gripOf(rendered), "ArrowDown"), "the height").toBe(false);
      point(gripOf(rendered), "pointerdown", [230, 60]);
      point(document, "pointermove", [120, 90]);
      point(document, "pointerup", [120, 90]);
      const [width, height] = sizeOf(rendered.root);
      expect(width, "width").toBe(90);
      expect(height, "height").toBeGreaterThan(before);
    },
  },
  ...(["onResizeStart", "onResizeEnd"] as const).map((prop): Entry => ({
    ...holds,
    id: `FloatingWindow.resize.${prop === "onResizeStart" ? "start" : "end"}`,
    says: `${prop} runs once for a drag of the handle by the primary button, one the browser cancels included`,
    about: `prop ${prop}`,
    fixture: resizable({ [prop]: hears(prop) }),
    assert: (rendered) => {
      const handled = gripOf(rendered);
      const steps = (last: string, init: PointerEventInit = {}) => [
        heardSince(() => point(handled, "pointerdown", [230, 180], init)).length,
        heardSince(() => point(document, last, [230, 180], init)).length,
      ];
      const once = prop === "onResizeStart" ? [1, 0] : [0, 1];
      expect(steps("pointerup"), "let go").toEqual(once);
      expect(steps("pointercancel"), "cancelled").toEqual(once);
      expect(steps("pointerup", { button: 2 }), "another button").toEqual([0, 0]);
    },
  })),
  {
    ...holds,
    id: "FloatingWindow.resize-handle.room",
    says: "a resize stops at the side of the viewport, constrainOffset away from it, and constrainToViewport={false} lets it go on",
    about: "prop constrainToViewport",
    fixture: resizable({
      dimensions: { initialWidth: 100, initialHeight: 100 },
      constrainOffset: 15,
    }),
    assert: (rendered) => {
      const { width, height } = viewport();
      const pull = () => {
        point(gripOf(rendered), "pointerdown", [130, 130]);
        point(document, "pointermove", [5000, 5000]);
        point(document, "pointerup", [5000, 5000]);
      };
      pull();
      expect(sizeOf(rendered.root), "kept").toEqual([width - 55, height - 55]);
      rendered.update({ constrainToViewport: false });
      pull();
      expect(sizeOf(rendered.root)[0], "free").toBeGreaterThan(width);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.right-to-left",
    says: "in a page written right to left the handle is still at the right, and a move to the right and the right arrow still widen the window",
    about: "export FloatingWindow.ResizeHandle",
    fixture: { ...resizable(), pageDir: "rtl" },
    assert: async (rendered) => {
      const { root } = rendered;
      const handled = gripOf(rendered);
      const { right, bottom } = root.getBoundingClientRect();
      const corner = handled.getBoundingClientRect();
      expect([corner.right, corner.bottom], "corner").toEqual([right, bottom]);
      expect(sizeOf(handled), "size").toEqual([24, 24]);
      point(handled, "pointerdown", [230, 180]);
      point(document, "pointermove", [250, 180]);
      point(document, "pointerup", [250, 180]);
      expect(sizeOf(root)[0], "a move to the right").toBe(220);
      pressKey(handled, "ArrowRight");
      expect(sizeOf(root)[0], "the right arrow").toBe(230);
      expect(await placeOf(root), "place").toEqual([40, 40]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.separator",
    says: "the handle is a named separator that Tab reaches, with the width as its value and the limits of the width around it, after a resize too",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable(),
    assert: async (rendered) => {
      const handled = gripOf(rendered);
      const names = ["label", "orientation", "valuemin", "valuenow", "valuemax"];
      expect([handled.getAttribute("role"), handled.tabIndex], "role").toEqual(["separator", 0]);
      expect(ariaOf(handled, names), "at the start").toEqual([
        "Resize window",
        "vertical",
        "100",
        "200",
        "300",
      ]);
      pressKey(handled, "ArrowRight");
      await measured();
      expect(ariaOf(handled, ["valuenow"]), "after a key").toEqual(["210"]);
      rendered.update({ dimensions: { ...dimensions, maxWidth: 600 } });
      expect(ariaOf(handled, ["valuenow", "valuemax"]), "other limits").toEqual(["210", "600"]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.height-alone",
    says: "a handle that changes the height alone has the height as its value",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({ dimensions: { initialHeight: 150, minHeight: 80, maxHeight: 300 } }),
    assert: (rendered) => {
      const names = ["orientation", "valuemin", "valuenow", "valuemax"];
      expect(ariaOf(gripOf(rendered), names)).toEqual([null, "80", "150", "300"]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.nothing-to-resize",
    says: "with no dimensions the handle has no value and no tab stop, and a drag and a key of it do nothing",
    about: "export FloatingWindow.ResizeHandle",
    fixture: floating(
      { onSizeChange: hears("size"), onResizeStart: hears("start"), onResizeEnd: hears("end") },
      [handle()],
    ),
    assert: (rendered) => {
      const handled = gripOf(rendered);
      expect(handled.hasAttribute("tabindex"), "tab stop").toBe(false);
      expect(ariaOf(handled, ["valuenow"]), "value").toEqual([null]);
      const told = heardSince(() => {
        point(handled, "pointerdown", [50, 50]);
        point(document, "pointermove", [90, 90]);
        point(document, "pointerup", [90, 90]);
        pressKey(handled, "ArrowRight");
        pressKey(handled, "Home");
      });
      expect(told).toEqual([]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.own-handler",
    says: "onKeyDown on the handle runs first, and preventDefault in it keeps the size",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({}, { onKeyDown: (event: Event) => event.preventDefault() }),
    assert: (rendered) => {
      pressKey(gripOf(rendered), "ArrowRight");
      expect(sizeOf(rendered.root)).toEqual([200, 150]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.ref",
    says: "a ref on the handle is called once",
    about: "export FloatingWindow.ResizeHandle",
    fixture: fixture("Box", {}, "Stand"),
    assert: ({ beside }) =>
      expect(heardSince(() => beside(resizable({}, { ref: hears("ref") })))).toHaveLength(1),
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.leaves",
    says: "a window that leaves the page in the middle of a resize still tells onResizeEnd",
    about: "prop onResizeEnd",
    fixture: fixture("Box", {}, "Stand"),
    assert: async ({ beside, classOf }) => {
      const { unmount } = beside(resizable({ onResizeEnd: hears("end") }));
      const handled = document.querySelector(`.${classOf(grip)}`) as Element;
      point(handled, "pointerdown", [230, 180]);
      heard.length = 0;
      unmount();
      await settled();
      expect(heard.splice(0)).toEqual(["end"]);
    },
  },
  {
    ...holds,
    id: "FloatingWindow.resize-handle.axe",
    says: "a named window with a handle has nothing for axe to report",
    about: "export FloatingWindow.ResizeHandle",
    fixture: resizable({ "aria-label": "Notes" }),
    assert: async ({ axe }) => expect(await axe()).toEqual([]),
  },
  outsideItsRoot(
    "FloatingWindowResizeHandle",
    "FloatingWindow.ResizeHandle",
    "FloatingWindow",
    "FloatingWindow.resize-handle.outside",
  ),
];

export const floatingWindowSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "FloatingWindow",
      reference,
      fixture: floating,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("FloatingWindow", floating).filter(
      ({ id }) => id !== positionProps,
    ),
    ...placement,
    ...variables,
    ...shared,
    ...resizing,
  ],
};
