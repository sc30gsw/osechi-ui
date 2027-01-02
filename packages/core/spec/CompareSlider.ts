import { expect } from "vite-plus/test";
import { computed, soon, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "before",
    "after",
    "orientation",
    "position",
    "defaultPosition",
    "onPositionChange",
    "handle",
    "withHandle",
    "changePositionOnHover",
    "keyboardStep",
    "transition",
    "disabled",
  ],
  parts: ["root", "before", "after", "divider", "handle"],
  variables: ["--compare-divider-width", "--compare-divider-color", "--compare-handle-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Found = Pick<Rendered, "at">;

const compare = (props: Props = {}): Fixture =>
  unbuilt("CompareSlider", {
    "aria-label": "Compare",
    before: "Before",
    after: "After",
    h: 100,
    w: 200,
    ...props,
  });

const part = (name: string) => ({ part: name });
const handleOf = ({ at }: Found) => at(part("handle"));
const now = (found: Found) => Number(handleOf(found).getAttribute("aria-valuenow"));

const heard: number[] = [];

const nextTask = () => new Promise((resolve) => setTimeout(resolve));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function press(target: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  target.dispatchEvent(event);
  await nextTask();
  return event.defaultPrevented;
}

function mouse(
  target: EventTarget,
  type: string,
  root: HTMLElement,
  at: readonly [number, number],
  button = 0,
) {
  const { left, top } = root.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      button,
      cancelable: true,
      clientX: left + at[0],
      clientY: top + at[1],
    }),
  );
}

async function dragFrom(
  target: Element,
  root: HTMLElement,
  from: readonly [number, number],
  to: readonly [number, number],
  button = 0,
) {
  mouse(target, "mousedown", root, from, button);
  await nextFrame();
  mouse(document, "mousemove", root, to);
  await nextFrame();
  mouse(document, "mouseup", root, to);
  await nextFrame();
}

const button = (text: string) => {
  const element = document.createElement("button");
  element.textContent = text;
  return element;
};

const paddedText = (text: string) => {
  const element = document.createElement("span");
  element.textContent = text;
  element.style.padding = "8px";
  return element;
};

const entries: readonly Entry[] = [
  {
    id: "CompareSlider.before.shown-to-the-divider",
    says: "the first layer shows on the left of the divider and the second on its right",
    about: "prop before",
    fixture: compare({ position: 30 }),
    assert: (found) => {
      expect(found.at(part("before")).textContent).toBe("Before");
      expect(computed(found.at(part("before")), "clip-path")).toBe("inset(0px 70% 0px 0px)");
      expect(computed(found.at(part("after")), "clip-path")).toBe("inset(0px 0px 0px 30%)");
      const divider = found.at(part("divider")).getBoundingClientRect();
      const root = found.root.getBoundingClientRect();
      expect(divider.left + divider.width / 2 - root.left, "the divider").toBeCloseTo(60, 1);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.after.right-to-left",
    says: "the sides stay where they are in a right-to-left page",
    about: "prop after",
    fixture: compare({ dir: "rtl", position: 30 }),
    assert: async (found) => {
      expect(found.at(part("after")).textContent).toBe("After");
      expect(computed(found.at(part("before")), "clip-path")).toBe("inset(0px 70% 0px 0px)");
      await press(handleOf(found), "ArrowRight");
      const divider = found.at(part("divider")).getBoundingClientRect();
      expect(
        divider.left + divider.width / 2 - found.root.getBoundingClientRect().left,
      ).toBeCloseTo(60, 1);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.orientation.vertical",
    says: "a vertical slider shows the first layer above the divider, and drags and arrow keys go down",
    about: "prop orientation",
    fixture: compare({ defaultPosition: 30, orientation: "vertical" }),
    assert: async (found) => {
      expect(computed(found.at(part("before")), "clip-path")).toBe("inset(0px 0px 70%)");
      expect(computed(found.at(part("after")), "clip-path")).toBe("inset(30% 0px 0px)");
      expect(handleOf(found).getAttribute("aria-orientation")).toBe("vertical");
      await press(handleOf(found), "ArrowDown");
      expect(now(found), "ArrowDown").toBe(35);
      await press(handleOf(found), "ArrowUp");
      expect(now(found), "ArrowUp").toBe(30);
      await dragFrom(found.root, found.root, [10, 20], [10, 80]);
      expect(now(found), "a drag").toBe(80);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.position.held",
    says: "an app that holds position is told of each move, and the divider goes where the app says, between 0 and 100",
    about: "prop position",
    fixture: compare({ position: 40, onPositionChange: (to: number) => heard.push(to) }),
    assert: async (found) => {
      heard.length = 0;
      await press(handleOf(found), "ArrowRight");
      expect(heard).toEqual([45]);
      expect(now(found), "until the app takes it").toBe(40);
      found.update({ position: 45 });
      expect(now(found), "taken").toBe(45);
      found.update({ position: 140 });
      expect(now(found), "past the end").toBe(100);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.default-position.given",
    says: "defaultPosition is where the divider starts",
    about: "prop defaultPosition",
    fixture: compare({ defaultPosition: 20 }),
    assert: (found) => {
      expect(now(found)).toBe(20);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.on-position-change.drag",
    says: "a press anywhere moves the divider there and gives the handle the focus, and a drag goes on past the edge",
    about: "prop onPositionChange",
    fixture: compare({ onPositionChange: (to: number) => heard.push(to) }),
    assert: async (found) => {
      heard.length = 0;
      await dragFrom(found.at(part("before")), found.root, [40, 50], [260, 50]);
      expect(heard).toEqual([20, 100]);
      expect(now(found)).toBe(100);
      expect(document.activeElement).toBe(handleOf(found));
    },
    status: "holds",
  },
  {
    id: "CompareSlider.on-position-change.no-ring",
    says: "a press gives the handle the focus without the ring of the keyboard, also after an element that showed it",
    about: "part handle",
    fixture: compare({ before: () => button("Details") }),
    assert: async (found) => {
      const control = found.at(part("before")).querySelector("button");
      if (control === null) throw new Error("the layer has no control");
      control.focus({ focusVisible: true });
      expect(control.matches(":focus-visible"), "the ring before").toBe(true);
      await dragFrom(found.root, found.root, [150, 90], [160, 90]);
      expect(document.activeElement).toBe(handleOf(found));
      expect(handleOf(found).matches(":focus-visible"), "the ring").toBe(false);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.layers.inert",
    says: "inert given to a layer through attributes keeps it out of reach, also as the empty text HTML writes",
    about: "part after",
    fixture: compare({ attributes: { before: { inert: "" }, after: { inert: true } } }),
    assert: (found) => {
      expect(found.at(part("before")).inert, "empty text").toBe(true);
      expect(found.at(part("after")).inert, "true").toBe(true);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.on-position-change.other-button",
    says: "a press of another mouse button than the main one moves nothing",
    about: "prop onPositionChange",
    fixture: compare(),
    assert: async (found) => {
      await dragFrom(found.root, found.root, [40, 50], [160, 50], 2);
      expect(now(found)).toBe(50);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.keyboard.keys",
    says: "the arrow keys move the divider, Home and End take it to an end, and a key with a modifier or another key is left alone",
    about: "part handle",
    fixture: compare(),
    assert: async (found) => {
      const handle = handleOf(found);
      const moves = [
        ["ArrowRight", 55],
        ["ArrowUp", 60],
        ["ArrowLeft", 55],
        ["ArrowDown", 50],
        ["Home", 0],
        ["ArrowLeft", 0],
        ["End", 100],
        ["ArrowRight", 100],
      ] as const;
      for (const [key, to] of moves) {
        expect(await press(handle, key), `${key} is taken`).toBe(true);
        expect(now(found), key).toBe(to);
      }
      for (const key of ["Tab", "a", "toString"]) {
        expect(await press(handle, key), key).toBe(false);
      }
      expect(await press(handle, "ArrowLeft", { altKey: true }), "with Alt").toBe(false);
      expect(now(found)).toBe(100);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.keyboard-step.step",
    says: "keyboardStep is how far an arrow key goes, and the spoken position keeps its decimals",
    about: "prop keyboardStep",
    fixture: compare({ defaultPosition: 0.1, keyboardStep: 0.2 }),
    assert: async (found) => {
      await press(handleOf(found), "ArrowRight");
      expect(handleOf(found).getAttribute("aria-valuetext")).toBe("0.3%");
      found.update({ keyboardStep: 20.125 });
      await press(handleOf(found), "ArrowRight");
      expect(handleOf(found).getAttribute("aria-valuetext")).toBe("20.425%");
    },
    status: "holds",
  },
  {
    id: "CompareSlider.handle.attributes",
    says: "the handle is a slider with the name, the value and the tab stop that the component is given",
    about: "part handle",
    fixture: compare({
      "aria-describedby": "help",
      "aria-valuetext": "Half",
      tabindex: 3,
    }),
    assert: (found) => {
      const handle = handleOf(found);
      const read = (name: string) => handle.getAttribute(name);
      expect(read("role")).toBe("slider");
      expect(read("aria-label")).toBe("Compare");
      expect(read("aria-describedby")).toBe("help");
      expect(read("aria-valuetext")).toBe("Half");
      expect([read("aria-valuemin"), read("aria-valuemax")]).toEqual(["0", "100"]);
      expect(read("tabindex")).toBe("3");
      expect(found.root.hasAttribute("aria-label"), "the root").toBe(false);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.handle.given-attributes",
    says: "attributes given to the handle name it and tell it disabled, and an onKeyDown of the slider can keep a key from it",
    about: "part handle",
    fixture: compare({
      "aria-label": undefined,
      attributes: { handle: { "aria-label": "Named by the part", "aria-disabled": "true" } },
      onKeyDown: (event: KeyboardEvent) => {
        if (event.key === "ArrowLeft") event.preventDefault();
      },
    }),
    assert: async (found) => {
      expect(handleOf(found).getAttribute("aria-label")).toBe("Named by the part");
      expect(handleOf(found).getAttribute("aria-disabled")).toBe("true");
      await press(handleOf(found), "ArrowLeft");
      expect(now(found), "kept").toBe(50);
      await press(handleOf(found), "ArrowRight");
      expect(now(found), "let through").toBe(55);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.handle.custom",
    says: "handle takes the place of the round one, is as large as its content and drags the divider",
    about: "prop handle",
    fixture: compare({ handle: () => button("Grip") }),
    assert: async (found) => {
      const handle = handleOf(found);
      const grip = handle.querySelector("button");
      if (grip === null) throw new Error("the handle has no grip");
      expect(handle.querySelector("svg"), "the round one").toBe(null);
      expect(handle.getBoundingClientRect().width).toBeCloseTo(
        grip.getBoundingClientRect().width,
        0,
      );
      await dragFrom(grip, found.root, [100, 50], [160, 50]);
      expect(now(found)).toBe(80);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.handle.several",
    says: "the nodes of handle lie beside each other, and the handle is as high as what it draws",
    about: "prop handle",
    fixture: compare({ handle: () => [paddedText("Be"), paddedText("fore")] }),
    assert: (found) => {
      const handle = handleOf(found);
      const [first, second] = [...handle.querySelectorAll("span")].map((node) =>
        node.getBoundingClientRect(),
      );
      if (first === undefined || second === undefined) throw new Error("the handle has no nodes");
      expect(second.left, "beside the first").toBeCloseTo(first.right, 0);
      expect(handle.getBoundingClientRect().height).toBeCloseTo(first.height, 0);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.handle.forced-colours",
    says: "in forced colours the round handle has a border, and a handle of the app's own has none",
    about: "prop handle",
    media: { forcedColors: true },
    fixture: compare(),
    assert: (found) => {
      expect(computed(handleOf(found), "border-top-width")).toBe("1px");
      found.update({ handle: "Grip" });
      expect(computed(handleOf(found), "border-top-width")).toBe("0px");
    },
    status: "holds",
  },
  {
    id: "CompareSlider.with-handle.none",
    says: "withHandle={false} hides the handle, which still takes the focus and the keys, and the slider shows the focus",
    about: "prop withHandle",
    fixture: compare({ withHandle: false }),
    assert: async (found) => {
      const handle = handleOf(found);
      expect(computed(handle, "opacity")).toBe("0");
      expect(handle.tabIndex).toBe(0);
      handle.focus({ focusVisible: true });
      expect(handle.matches(":focus-visible"), "focus from the keyboard").toBe(true);
      expect(computed(found.root, "outline-style")).toBe("solid");
      await press(handle, "ArrowRight");
      expect(now(found)).toBe(55);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.change-position-on-hover.follows",
    says: "with changePositionOnHover the divider follows the mouse at once, but over a control in a layer",
    about: "prop changePositionOnHover",
    fixture: compare({
      changePositionOnHover: true,
      before: () => button("Details"),
      transition: true,
    }),
    assert: async (found) => {
      mouse(found.root, "mousemove", found.root, [150, 50]);
      await soon(() => expect(now(found)).toBe(75));
      expect(computed(found.at(part("divider")), "transition-duration")).toBe("0s");
      const control = found.at(part("before")).querySelector("button");
      if (control === null) throw new Error("the layer has no control");
      mouse(control, "mousemove", found.root, [10, 10]);
      await nextFrame();
      expect(now(found), "over a control").toBe(75);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.transition.duration",
    says: "transition slides the divider for 150 milliseconds or the number given, and not in a drag",
    about: "prop transition",
    fixture: compare(),
    assert: async (found) => {
      const read = () =>
        ["before", "after", "divider"].map((name) =>
          computed(found.at(part(name)), "transition-duration"),
        );
      const all = (duration: string) => [duration, duration, duration];
      expect(read(), "without it").toEqual(all("0s"));
      found.update({ transition: true });
      expect(read(), "true").toEqual(all("0.15s"));
      found.update({ transition: 300 });
      expect(read(), "a number").toEqual(all("0.3s"));
      mouse(found.root, "mousedown", found.root, [40, 50]);
      await nextFrame();
      expect(read(), "in a drag").toEqual(all("0s"));
      expect(handleOf(found).hasAttribute("data-dragging"), "dragged").toBe(true);
      mouse(document, "mouseup", found.root, [40, 50]);
      await soon(() => expect(read(), "after it").toEqual(all("0.3s")));
      expect(handleOf(found).hasAttribute("data-dragging"), "let go").toBe(false);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.layers.controls",
    says: "a press on a control in a layer is that control's, and a layer that is hidden whole is out of reach",
    about: "part before",
    fixture: compare({ before: () => button("Details") }),
    assert: async (found) => {
      const layer = found.at(part("before"));
      const control = layer.querySelector("button");
      if (control === null) throw new Error("the layer has no control");
      await dragFrom(control, found.root, [10, 10], [160, 10]);
      expect(now(found), "a drag from the control").toBe(50);
      expect(document.activeElement, "the focus").not.toBe(handleOf(found));
      expect(layer.inert, "in view").toBe(false);
      await press(handleOf(found), "Home");
      expect(layer.inert, "at 0").toBe(true);
      await press(handleOf(found), "End");
      expect(layer.inert, "at 100").toBe(false);
      expect(found.at(part("after")).inert, "the other").toBe(true);
    },
    status: "holds",
  },
  {
    id: "CompareSlider.disabled.still",
    says: "a disabled slider takes no key, no press and no focus, and its layers are out of reach",
    about: "prop disabled",
    fixture: compare({ changePositionOnHover: true, disabled: true }),
    assert: async (found) => {
      const handle = handleOf(found);
      await press(handle, "ArrowRight");
      await dragFrom(found.root, found.root, [40, 50], [160, 50]);
      mouse(found.root, "mousemove", found.root, [150, 50]);
      await nextFrame();
      expect(now(found)).toBe(50);
      expect(handle.tabIndex).toBe(-1);
      expect(handle.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).not.toBe(handle);
      expect([found.at(part("before")).inert, found.at(part("after")).inert]).toEqual([true, true]);
    },
    status: "holds",
  },
  ...(
    [
      ["divider-width", "the width of the divider", "divider", "width", "7px"],
      [
        "divider-color",
        "the colour of the divider",
        "divider",
        "background-color",
        testColours.salmon,
      ],
      ["handle-size", "the width of the handle", "handle", "width", "41px"],
    ] as const
  ).map(([name, says, address, property, value]): Entry => ({
    id: `CompareSlider.variable.${name}`,
    says: `--compare-${name} is ${says}`,
    about: `variable --compare-${name}`,
    fixture: compare({ vars: () => ({ root: { [`--compare-${name}`]: value } }) }),
    assert: ({ at }) => {
      expect(computed(at(part(address)), property)).toBe(value);
    },
    status: "holds",
  })),
];

export const compareSliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "CompareSlider",
      reference,
      fixture: (props) => compare(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...entries,
  ],
};
