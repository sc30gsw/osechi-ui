import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { keyOn, pressAround } from "#/spec/slider-gestures.ts";
import { rootPromises } from "#/spec/system-props.ts";
import { expectSeenOverEveryColour } from "#/spec/thumb-contrast.ts";

const reference = {
  props: [
    "defaultValue",
    "disabled",
    "hiddenInputProps",
    "lightness",
    "name",
    "onChange",
    "onChangeEnd",
    "onScrubEnd",
    "onScrubStart",
    "saturation",
    "size",
    "step",
    "thickness",
    "thumbSize",
    "value",
    "withThumbIndicator",
  ],
  parts: ["root", "thumb"],
  variables: ["--cw-size", "--cw-thickness", "--cw-thumb-size", "--cw-ring-background"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;
const holds = { status: "holds" } as const;

const heard: string[] = [];
const hears = {
  onChange: (value: number) => void heard.push(`change ${value}`),
  onChangeEnd: (value: number) => void heard.push(`end ${value}`),
  onScrubStart: () => void heard.push("start"),
  onScrubEnd: () => void heard.push("over"),
};
const ends = () => heard.filter((call) => call.startsWith("end")).map((call) => call.slice(4));

const wheel = (props: PropsOf<"ColorWheel"> = {}) =>
  fixture("ColorWheel", { "aria-label": "Hue", ...props });
const withEveryPart = (props: Props) => unbuilt("ColorWheel", { "aria-label": "Hue", ...props });

const part = (name: string) => ({ part: name });
const thumbOf = ({ at }: Pick<Rendered, "at">) => at(part("thumb"));
const aria = (rendered: Pick<Rendered, "at">, name: string) =>
  thumbOf(rendered).getAttribute(`aria-${name}`);
const settled = () => new Promise((resolve) => setTimeout(resolve));

async function press(rendered: Pick<Rendered, "at">, key: string, modifiers?: KeyboardEventInit) {
  const isTaken = keyOn(thumbOf(rendered), key, modifiers);
  await settled();
  return isTaken;
}

const hiddenIn = (root: Element) => {
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (hidden === null) throw new Error("The root holds no hidden input.");
  return hidden;
};

type KeyCase = readonly [
  about: Entry["about"],
  says: string,
  props: PropsOf<"ColorWheel">,
  keys: readonly string[],
  values: readonly number[],
];

const keyCases: readonly KeyCase[] = [
  [
    "prop step",
    "an arrow key moves by step",
    { defaultValue: 45, step: 15 },
    ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown"],
    [60, 75, 60, 45],
  ],
  [
    "prop step",
    "a page key moves by ten steps",
    { defaultValue: 50, step: 2 },
    ["PageUp", "PageDown"],
    [70, 50],
  ],
  [
    "prop step",
    "a key goes round at the top",
    { defaultValue: 350, step: 10 },
    ["ArrowRight", "ArrowLeft"],
    [0, 350],
  ],
  [
    "prop step",
    "Home goes to 0 and End to the last step under 360",
    { defaultValue: 50, step: 25 },
    ["End", "Home"],
    [350, 0],
  ],
  [
    "prop step",
    "a fraction of a degree stays exact",
    { defaultValue: 0.1, step: 0.1 },
    ["ArrowRight", "ArrowRight"],
    [0.2, 0.3],
  ],
];

const keyEntries: readonly Entry[] = keyCases.map(([about, says, props, keys, values], index) => ({
  ...holds,
  id: `ColorWheel.keys.case-${index + 1}`,
  says,
  about,
  fixture: wheel({ ...props, ...hears }),
  assert: async (rendered) => {
    heard.length = 0;
    for (const key of keys) expect(await press(rendered, key), `${key} is taken`).toBe(true);
    expect(heard).toEqual(values.flatMap((value) => [`change ${value}`, `end ${value}`]));
  },
}));

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorWheel.keys.shift",
    says: "an arrow key with Shift moves by ten steps, and one with Alt, Control or Meta is left to the browser",
    about: "part thumb",
    fixture: wheel({ defaultValue: 40, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      for (const modifier of ["altKey", "ctrlKey", "metaKey"])
        expect(await press(rendered, "ArrowLeft", { [modifier]: true }), modifier).toBe(false);
      expect(heard, "with a modifier").toEqual([]);
      await press(rendered, "ArrowLeft", { shiftKey: true });
      expect(ends(), "with Shift").toEqual(["30"]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.keys.others",
    says: "a key that moves nothing is left to the browser",
    about: "part thumb",
    fixture: wheel(hears),
    assert: async (rendered) => {
      heard.length = 0;
      for (const key of ["a", "Enter", "toString"])
        expect(await press(rendered, key), key).toBe(false);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.keys.own-handler",
    says: "an onKeyDown of the app runs first, and its preventDefault keeps the slider still",
    about: "part root",
    fixture: wheel({ ...hears, onKeyDown: (event: KeyboardEvent) => event.preventDefault() }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowUp");
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.start",
    says: "the slider starts at defaultValue, else at 0",
    about: "prop defaultValue",
    fixture: wheel({ defaultValue: 30 }),
    assert: (rendered) => {
      expect(aria(rendered, "valuenow")).toBe("30");
      const { unmount } = rendered.beside(wheel({ "aria-label": "Beside" }));
      const beside = document.querySelector('[aria-label="Beside"]');
      expect(beside?.getAttribute("aria-valuenow"), "none").toBe("0");
      unmount();
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.follows",
    says: "the thumb, its text and the form follow value",
    about: "prop value",
    fixture: wheel({ value: 90, name: "hue" }),
    assert: (rendered) => {
      const read = () => [
        aria(rendered, "valuenow"),
        aria(rendered, "valuetext"),
        hiddenIn(rendered.root).value,
        computed(thumbOf(rendered), "background-color"),
      ];
      expect(read(), "90").toEqual(["90", "90°", "90", "rgb(128, 255, 0)"]);
      rendered.update({ value: 180 });
      expect(read(), "180").toEqual(["180", "180°", "180", "rgb(0, 255, 255)"]);
      expect(hiddenIn(rendered.root).name).toBe("hue");
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.kept",
    says: "a value the app does not take is undone",
    about: "prop value",
    fixture: wheel({ value: 10, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowRight");
      expect([aria(rendered, "valuenow"), heard]).toEqual(["10", ["change 11", "end 11"]]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.form",
    says: "a form gets the value under name",
    about: "prop name",
    fixture: wheel({ defaultValue: 40, name: "hue" }),
    assert: ({ root }) => {
      const { name, value } = hiddenIn(root);
      expect({ name, value }).toEqual({ name: "hue", value: "40" });
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.told-of-a-change",
    says: "onChange gets each new value",
    about: "prop onChange",
    fixture: wheel({ defaultValue: 10, onChange: hears.onChange }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowRight");
      await press(rendered, "ArrowRight");
      expect(heard).toEqual(["change 11", "change 12"]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.value.told-of-the-end",
    says: "onChangeEnd gets the value once, when a drag ends",
    about: "prop onChangeEnd",
    fixture: wheel({ step: 15, onChangeEnd: hears.onChangeEnd }),
    assert: async ({ root }) => {
      heard.length = 0;
      const release = () => void heard.push("release");
      document.addEventListener("mouseup", release, { capture: true, once: true });
      await pressAround(root, 92);
      expect(heard).toEqual(["release", "end 90"]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.drag.calls",
    says: "a drag calls onScrubStart, onChange, onChangeEnd and onScrubEnd, in this order",
    about: "prop onScrubStart",
    fixture: wheel({ step: 15, ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      await pressAround(root, 92);
      expect([heard[0], heard[1], ...heard.slice(-2)]).toEqual([
        "start",
        "change 90",
        "end 90",
        "over",
      ]);
      expect(ends(), "it ends once").toEqual(["90"]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.drag.other-buttons",
    says: "a press of another button than the main one moves nothing",
    about: "prop onScrubEnd",
    fixture: wheel(hears),
    assert: async ({ root }) => {
      heard.length = 0;
      await pressAround(root, 90, 1);
      await pressAround(root, 90, 2);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.disabled.still",
    says: "disabled keeps the value from the pointer and the keys, takes the thumb out of the tab order, and still gives the value to the form",
    about: "prop disabled",
    fixture: wheel({ defaultValue: 40, name: "hue", disabled: true, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await pressAround(rendered.root, 90);
      expect(await press(rendered, "ArrowUp"), "the key is taken").toBe(false);
      expect(heard).toEqual([]);
      expect([aria(rendered, "disabled"), thumbOf(rendered).tabIndex]).toEqual(["true", -1]);
      expect(rendered.root.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      expect([hiddenIn(rendered.root).value, hiddenIn(rendered.root).disabled]).toEqual([
        "40",
        false,
      ]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.disabled.fieldset",
    says: "a disabled fieldset around it keeps the user out too",
    about: "prop disabled",
    fixture: wheel(hears),
    assert: async (rendered) => {
      heard.length = 0;
      const fieldset = document.createElement("fieldset");
      const { root, container } = rendered;
      root.before(fieldset);
      fieldset.append(root);
      fieldset.disabled = true;
      await pressAround(root, 90);
      await press(rendered, "ArrowUp");
      expect(heard).toEqual([]);
      expect(computed(thumbOf(rendered), "visibility"), "Tab passes it").toBe("hidden");
      const drawn = getComputedStyle(thumbOf(rendered), "::before");
      expect(
        [drawn.content, drawn.visibility, drawn.backgroundColor],
        "the thumb is still drawn",
      ).toEqual(['""', "visible", "rgb(255, 0, 0)"]);
      thumbOf(rendered).style.backgroundColor = "rgb(1, 2, 3)";
      thumbOf(rendered).style.borderColor = "rgb(4, 5, 6)";
      expect(
        [drawn.backgroundColor, drawn.borderTopColor],
        "the thumb still takes the colours an app gives it",
      ).toEqual(["rgb(1, 2, 3)", "rgb(4, 5, 6)"]);
      fieldset.before(root);
      fieldset.remove();
      expect(container.contains(root)).toBe(true);
    },
  },
];

const ringOf = ({ root }: Pick<Rendered, "root">) =>
  getComputedStyle(root, "::before").backgroundImage;
const sizeOf = ({ root }: Rendered) => computed(root, "width");
const thumbSizeOf = (rendered: Rendered) => computed(thumbOf(rendered), "width");
const thicknessOf = ({ root }: Rendered) => {
  const probe = document.createElement("div");
  probe.style.width = "var(--cw-thickness)";
  root.append(probe);
  const { width } = getComputedStyle(probe);
  probe.remove();
  return width;
};

const shownEntries: readonly Entry[] = [
  {
    ...holds,
    id: "ColorWheel.thumb.slider",
    says: "the thumb is a slider from 0 to the last step under 360, named by aria-label",
    about: "part thumb",
    fixture: wheel({ step: 45 }),
    assert: (rendered) => {
      expect(thumbOf(rendered).getAttribute("role")).toBe("slider");
      expect(["label", "valuemin", "valuemax"].map((name) => aria(rendered, name))).toEqual([
        "Hue",
        "0",
        "315",
      ]);
      expect(rendered.root.hasAttribute("aria-label"), "on the root").toBe(false);
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumb.text",
    says: "aria-valuetext of the app is what assistive technology reads",
    about: "part thumb",
    fixture: wheel({ "aria-valuetext": "red" }),
    assert: (rendered) => {
      expect(aria(rendered, "valuetext")).toBe("red");
      rendered.update({ "aria-valuetext": undefined, value: 450 });
      expect([aria(rendered, "valuetext"), aria(rendered, "valuenow")], "past a turn").toEqual([
        "90°",
        "90",
      ]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumb.attributes",
    says: "the thumb keeps the name, the text and the tab order its attributes give, unless a prop does",
    about: "part thumb",
    fixture: unbuilt("ColorWheel", {
      attributes: { thumb: { "aria-label": "Tint", "aria-valuetext": "red", tabindex: 3 } },
    }),
    assert: (rendered) => {
      const read = () => [
        aria(rendered, "label"),
        aria(rendered, "valuetext"),
        thumbOf(rendered).tabIndex,
      ];
      expect(read(), "the attributes").toEqual(["Tint", "red", 3]);
      rendered.update({ "aria-label": "Hue", "aria-valuetext": "crimson", tabindex: 0 });
      expect(read(), "the props").toEqual(["Hue", "crimson", 0]);
      rendered.update({ disabled: true });
      expect(thumbOf(rendered).tabIndex, "disabled").toBe(-1);
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumb.hidden",
    says: "withThumbIndicator={false} hides the thumb, and leaves it in the tab order with its ring",
    about: "prop withThumbIndicator",
    fixture: wheel({ withThumbIndicator: false }),
    assert: (rendered) => {
      const drawn = () => computed(thumbOf(rendered), "background-color");
      expect([drawn(), thumbOf(rendered).tabIndex], "false").toEqual(["rgba(0, 0, 0, 0)", 0]);
      thumbOf(rendered).focus({ focusVisible: true } as FocusOptions);
      expect(computed(thumbOf(rendered), "outline-style"), "its ring").toBe("solid");
      rendered.update({ withThumbIndicator: true });
      expect(drawn(), "true").toBe("rgb(255, 0, 0)");
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumb.place",
    says: "the thumb lies in the middle of the ring, clockwise from the top",
    about: "part thumb",
    fixture: wheel({ value: 90 }),
    assert: ({ root, at, update }) => {
      const place = () => {
        const wheelBox = root.getBoundingClientRect();
        const box = at(part("thumb")).getBoundingClientRect();
        return [
          box.left + box.width / 2 - wheelBox.left,
          box.top + box.height / 2 - wheelBox.top,
        ].map(Math.round);
      };
      expect(place(), "90").toEqual([168, 90]);
      update({ value: 0 });
      expect(place(), "0").toEqual([90, 12]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.size.length",
    says: "size gives the diameter, a number as pixels, 180px unless given",
    about: "prop size",
    fixture: wheel(),
    assert: (rendered) => {
      expect(sizeOf(rendered), "none").toBe("180px");
      rendered.update({ size: 40 });
      expect(sizeOf(rendered), "a number").toBe("40px");
      rendered.update({ size: "2rem" });
      expect(sizeOf(rendered), "a length").toBe("32px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.size.variable",
    says: "--cw-size sets it too",
    about: "variable --cw-size",
    fixture: wheel({ style: { "--cw-size": "50px" } }),
    assert: (rendered) => {
      expect(sizeOf(rendered)).toBe("50px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.thickness.length",
    says: "thickness gives the width of the ring, 24px unless given",
    about: "prop thickness",
    fixture: wheel(),
    assert: (rendered) => {
      expect(thicknessOf(rendered), "none").toBe("24px");
      rendered.update({ thickness: 40 });
      expect(thicknessOf(rendered), "a number").toBe("40px");
      rendered.update({ thickness: "2rem" });
      expect(thicknessOf(rendered), "a length").toBe("32px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.thickness.variable",
    says: "--cw-thickness sets it too",
    about: "variable --cw-thickness",
    fixture: wheel({ style: { "--cw-thickness": "50px" } }),
    assert: (rendered) => {
      expect(thicknessOf(rendered)).toBe("50px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumbSize.length",
    says: "thumbSize gives the diameter of the thumb, 4px less than thickness unless given",
    about: "prop thumbSize",
    fixture: wheel(),
    assert: (rendered) => {
      expect(thumbSizeOf(rendered), "none").toBe("20px");
      rendered.update({ thumbSize: 40 });
      expect(thumbSizeOf(rendered), "a number").toBe("40px");
      rendered.update({ thumbSize: "2rem" });
      expect(thumbSizeOf(rendered), "a length").toBe("32px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumbSize.variable",
    says: "--cw-thumb-size sets it too",
    about: "variable --cw-thumb-size",
    fixture: wheel({ style: { "--cw-thumb-size": "50px" } }),
    assert: (rendered) => {
      expect(thumbSizeOf(rendered)).toBe("50px");
    },
  },
  {
    ...holds,
    id: "ColorWheel.saturation.drawn",
    says: "saturation colours the ring and the thumb",
    about: "prop saturation",
    fixture: wheel({ saturation: 0 }),
    assert: (rendered) => {
      expect(computed(thumbOf(rendered), "background-color")).toBe("rgb(128, 128, 128)");
      expect(ringOf(rendered)).toContain("rgb(128, 128, 128)");
    },
  },
  {
    ...holds,
    id: "ColorWheel.lightness.drawn",
    says: "lightness colours the ring and the thumb",
    about: "prop lightness",
    fixture: wheel({ lightness: 100 }),
    assert: (rendered) => {
      expect(computed(thumbOf(rendered), "background-color")).toBe("rgb(255, 255, 255)");
      expect(ringOf(rendered)).toContain("rgb(255, 255, 255)");
    },
  },
  {
    ...holds,
    id: "ColorWheel.ring.variable",
    says: "--cw-ring-background sets what the ring is drawn with",
    about: "variable --cw-ring-background",
    fixture: wheel({ style: { "--cw-ring-background": "linear-gradient(rgb(1, 2, 3), red)" } }),
    assert: (rendered) => {
      expect(ringOf(rendered)).toContain("rgb(1, 2, 3)");
    },
  },
  {
    ...holds,
    id: "ColorWheel.hidden-input.props",
    says: "hiddenInputProps go on the hidden input, over what the component gives it",
    about: "prop hiddenInputProps",
    fixture: wheel({ name: "hue", hiddenInputProps: { name: "tint", disabled: true } }),
    assert: ({ root }) => {
      expect([hiddenIn(root).name, hiddenIn(root).disabled]).toEqual(["tint", true]);
    },
  },
  {
    ...holds,
    id: "ColorWheel.thumb.seen",
    says: "the edge of the thumb has a contrast of 3 to 1 or more with what is next to it, over every colour",
    about: "part thumb",
    fixture: wheel(),
    assert: ({ at }) => expectSeenOverEveryColour(at(part("thumb"))),
  },
  {
    ...holds,
    id: "ColorWheel.accessibility.named",
    says: "axe finds nothing, at rest, with no thumb shown or disabled",
    about: "every part",
    fixture: wheel({ defaultValue: 40 }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ withThumbIndicator: false });
      expect(await axe(), "no thumb").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
];

export const colorWheelSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "ColorWheel",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("ColorWheel", withEveryPart),
    ...keyEntries,
    ...valueEntries,
    ...shownEntries,
  ],
};
