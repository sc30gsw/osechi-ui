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

const reference = {
  props: [
    "defaultValue",
    "disabled",
    "formatLabel",
    "hiddenInputProps",
    "largeStep",
    "marks",
    "name",
    "onChange",
    "onChangeEnd",
    "onScrubEnd",
    "onScrubStart",
    "readOnly",
    "restrictToMarks",
    "size",
    "step",
    "thumbSize",
    "value",
    "withLabel",
  ],
  parts: ["root", "thumb", "label", "marks", "mark"],
  variables: ["--slider-size", "--thumb-size"],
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

const slider = (props: PropsOf<"AngleSlider"> = {}) =>
  fixture("AngleSlider", { "aria-label": "Angle", ...props });
const withEveryPart = (props: Props) =>
  unbuilt("AngleSlider", { "aria-label": "Angle", marks: [{ value: 0, label: "N" }], ...props });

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
  props: PropsOf<"AngleSlider">,
  keys: readonly string[],
  values: readonly number[],
];

const compass = [{ value: 270 }, { value: 0 }, { value: 90 }, { value: 180 }];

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
    "prop largeStep",
    "a page key moves by largeStep",
    { defaultValue: 50, largeStep: 45 },
    ["PageUp", "PageDown"],
    [95, 50],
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
  [
    "prop restrictToMarks",
    "a key goes from mark to mark in the order of their values, round the circle",
    { defaultValue: 180, restrictToMarks: true, marks: compass },
    ["ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"],
    [270, 0, 270, 0, 270],
  ],
  [
    "prop restrictToMarks",
    "from between two marks a key goes to the next one that way",
    { value: 100, restrictToMarks: true, marks: compass },
    ["ArrowRight", "ArrowLeft"],
    [180, 90],
  ],
];

const keyEntries: readonly Entry[] = keyCases.map(([about, says, props, keys, values], index) => ({
  ...holds,
  id: `AngleSlider.keys.case-${index + 1}`,
  says,
  about,
  fixture: slider({ ...props, ...hears }),
  assert: async (rendered) => {
    heard.length = 0;
    for (const key of keys) expect(await press(rendered, key), `${key} is taken`).toBe(true);
    expect(heard).toEqual(values.flatMap((value) => [`change ${value}`, `end ${value}`]));
  },
}));

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "AngleSlider.keys.shift",
    says: "an arrow key with Shift moves by largeStep, and one with Alt, Control or Meta is left to the browser",
    about: "prop largeStep",
    fixture: slider({ defaultValue: 40, ...hears }),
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
    id: "AngleSlider.keys.others",
    says: "a key that moves nothing is left to the browser",
    about: "part thumb",
    fixture: slider(hears),
    assert: async (rendered) => {
      heard.length = 0;
      for (const key of ["a", "Enter", "toString"])
        expect(await press(rendered, key), key).toBe(false);
      rendered.update({ restrictToMarks: true, marks: [] });
      expect(await press(rendered, "ArrowUp"), "with no mark to go to").toBe(false);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.keys.own-handler",
    says: "an onKeyDown of the app runs first, and its preventDefault keeps the slider still",
    about: "part root",
    fixture: slider({ ...hears, onKeyDown: (event: KeyboardEvent) => event.preventDefault() }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowUp");
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.start",
    says: "the slider starts at defaultValue, else at 0",
    about: "prop defaultValue",
    fixture: slider({ defaultValue: 30 }),
    assert: (rendered) => {
      expect(aria(rendered, "valuenow")).toBe("30");
      const { unmount } = rendered.beside(slider({ "aria-label": "Beside" }));
      const beside = document.querySelector('[aria-label="Beside"]');
      expect(beside?.getAttribute("aria-valuenow"), "none").toBe("0");
      unmount();
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.follows",
    says: "the thumb, the label and the form follow value",
    about: "prop value",
    fixture: slider({ value: 90, name: "angle" }),
    assert: (rendered) => {
      const read = () => [
        aria(rendered, "valuenow"),
        rendered.at(part("label")).textContent,
        hiddenIn(rendered.root).value,
        computed(thumbOf(rendered), "transform"),
      ];
      expect(read(), "90").toEqual(["90", "90", "90", "matrix(0, 1, -1, 0, 0, 0)"]);
      rendered.update({ value: 180 });
      expect(read(), "180").toEqual(["180", "180", "180", "matrix(-1, 0, 0, -1, 0, 0)"]);
      expect(hiddenIn(rendered.root).name).toBe("angle");
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.kept",
    says: "a value the app does not take is undone",
    about: "prop value",
    fixture: slider({ value: 10, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowRight");
      expect([aria(rendered, "valuenow"), heard]).toEqual(["10", ["change 11", "end 11"]]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.form",
    says: "a form gets the value under name",
    about: "prop name",
    fixture: slider({ defaultValue: 40, name: "angle" }),
    assert: ({ root }) => {
      const { name, value } = hiddenIn(root);
      expect({ name, value }).toEqual({ name: "angle", value: "40" });
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.told-of-a-change",
    says: "onChange gets each new value",
    about: "prop onChange",
    fixture: slider({ defaultValue: 10, onChange: hears.onChange }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowRight");
      await press(rendered, "ArrowRight");
      expect(heard).toEqual(["change 11", "change 12"]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.value.told-of-the-end",
    says: "onChangeEnd gets the value once, when a drag ends",
    about: "prop onChangeEnd",
    fixture: slider({ step: 15, onChangeEnd: hears.onChangeEnd }),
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
    id: "AngleSlider.drag.calls",
    says: "a drag calls onScrubStart, onChange, onChangeEnd and onScrubEnd, in this order",
    about: "prop onScrubStart",
    fixture: slider({ step: 15, ...hears }),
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
    id: "AngleSlider.drag.marks",
    says: "with restrictToMarks a drag goes to the mark nearest on the circle, and ends with it",
    about: "prop restrictToMarks",
    fixture: slider({ restrictToMarks: true, marks: compass, ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      await pressAround(root, 100);
      await pressAround(root, 340);
      expect(ends()).toEqual(["90", "0"]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.drag.marks-off-step",
    says: "with restrictToMarks a drag reaches a mark that step does not land on",
    about: "prop restrictToMarks",
    fixture: slider({
      step: 90,
      restrictToMarks: true,
      marks: [{ value: 0 }, { value: 30 }, { value: 60 }],
      ...hears,
    }),
    assert: async ({ root }) => {
      heard.length = 0;
      await pressAround(root, 31);
      await pressAround(root, 50);
      expect(ends()).toEqual(["30", "60"]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.drag.other-buttons",
    says: "a press of another button than the main one moves nothing",
    about: "prop onScrubEnd",
    fixture: slider(hears),
    assert: async ({ root }) => {
      heard.length = 0;
      await pressAround(root, 90, 1);
      await pressAround(root, 90, 2);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.disabled.still",
    says: "disabled keeps the value from the pointer and the keys, takes the thumb out of the tab order, and still gives the value to the form",
    about: "prop disabled",
    fixture: slider({ defaultValue: 40, name: "angle", disabled: true, ...hears }),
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
    id: "AngleSlider.disabled.fieldset",
    says: "a disabled fieldset around it keeps the user out too",
    about: "prop disabled",
    fixture: slider(hears),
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
      fieldset.before(root);
      fieldset.remove();
      expect(container.contains(root)).toBe(true);
    },
  },
  {
    ...holds,
    id: "AngleSlider.read-only.still",
    says: "readOnly keeps the value, and leaves the thumb in the tab order",
    about: "prop readOnly",
    fixture: slider({ defaultValue: 40, readOnly: true, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await pressAround(rendered.root, 90);
      await press(rendered, "ArrowUp");
      expect(heard).toEqual([]);
      expect([aria(rendered, "readonly"), thumbOf(rendered).tabIndex]).toEqual(["true", 0]);
      expect(rendered.root.hasAttribute("data-read-only"), "data-read-only").toBe(true);
    },
  },
];

const shownEntries: readonly Entry[] = [
  {
    ...holds,
    id: "AngleSlider.thumb.slider",
    says: "the thumb is a slider from 0 to the last step under 360, named by aria-label",
    about: "part thumb",
    fixture: slider({ step: 45 }),
    assert: (rendered) => {
      expect(thumbOf(rendered).getAttribute("role")).toBe("slider");
      expect(["label", "valuemin", "valuemax"].map((name) => aria(rendered, name))).toEqual([
        "Angle",
        "0",
        "315",
      ]);
      expect(rendered.root.hasAttribute("aria-label"), "on the root").toBe(false);
    },
  },
  {
    ...holds,
    id: "AngleSlider.thumb.any-angle",
    says: "assistive technology reads the angle the thumb is at, also one that step does not reach or that is past a turn",
    about: "prop value",
    fixture: slider({ step: 45, value: 350 }),
    assert: (rendered) => {
      const read = () => [aria(rendered, "valuenow"), aria(rendered, "valuemax")];
      expect(read(), "off the steps").toEqual(["350", "350"]);
      rendered.update({ value: 400 });
      expect(read(), "past a turn").toEqual(["40", "315"]);
      rendered.update({ value: -90 });
      expect(read(), "the other way").toEqual(["270", "315"]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.thumb.attributes",
    says: "the thumb keeps the name and the tab order its attributes give, unless a prop does",
    about: "part thumb",
    fixture: unbuilt("AngleSlider", {
      attributes: { thumb: { "aria-label": "Turn", tabindex: 3 } },
    }),
    assert: (rendered) => {
      const read = () => [aria(rendered, "label"), thumbOf(rendered).tabIndex];
      expect(read(), "the attributes").toEqual(["Turn", 3]);
      rendered.update({ "aria-label": "Angle", tabindex: 0 });
      expect(read(), "the props").toEqual(["Angle", 0]);
      rendered.update({ disabled: true });
      expect(thumbOf(rendered).tabIndex, "disabled").toBe(-1);
    },
  },
  {
    ...holds,
    id: "AngleSlider.keys.no-step",
    says: "step={0} counts as 1 for the keys too",
    about: "prop step",
    fixture: slider({ step: 0, defaultValue: 10, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(rendered, "ArrowRight");
      await press(rendered, "PageUp");
      expect(ends()).toEqual(["11", "21"]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.label.hidden",
    says: "withLabel={false} draws no label",
    about: "prop withLabel",
    fixture: slider({ withLabel: false }),
    assert: ({ all, update }) => {
      expect(all(part("label")), "false").toHaveLength(0);
      update({ withLabel: true });
      expect(all(part("label")), "true").toHaveLength(1);
    },
  },
  {
    ...holds,
    id: "AngleSlider.label.format",
    says: "formatLabel makes the label, and its text is what assistive technology reads",
    about: "prop formatLabel",
    fixture: slider({ defaultValue: 90, formatLabel: (value) => `${value}°` }),
    assert: (rendered) => {
      expect(rendered.at(part("label")).textContent, "the label").toBe("90°");
      expect(aria(rendered, "valuetext"), "a text").toBe("90°");
      rendered.update({ formatLabel: () => null });
      expect(rendered.all(part("label")), "a label of nothing").toHaveLength(0);
      expect(aria(rendered, "valuetext"), "no text").toBeNull();
      rendered.update({ formatLabel: undefined });
      expect(aria(rendered, "valuetext"), "none").toBeNull();
    },
  },
  {
    ...holds,
    id: "AngleSlider.marks.drawn",
    says: "each mark is turned to its value, and assistive technology reads the label of the one the thumb is at",
    about: "prop marks",
    fixture: slider({
      defaultValue: 90,
      marks: [{ value: 0 }, { value: 90, label: "East" }],
    }),
    assert: async (rendered) => {
      const marks = rendered.all(part("mark"));
      expect(marks.map((mark) => mark.getAttribute("data-label"))).toEqual([null, "East"]);
      expect(marks[1] && computed(marks[1], "transform")).toBe("matrix(0, 1, -1, 0, 0, 0)");
      expect(aria(rendered, "valuetext"), "at East").toBe("East");
      await press(rendered, "Home");
      expect(aria(rendered, "valuetext"), "at a mark with no label").toBeNull();
      rendered.update({ marks: [] });
      expect(rendered.all(part("marks")), "no marks").toHaveLength(0);
    },
  },
  {
    ...holds,
    id: "AngleSlider.size.length",
    says: "size gives the diameter, a number as pixels, 60px unless given",
    about: "prop size",
    fixture: slider(),
    assert: ({ root, update }) => {
      const drawn = () => {
        const { width, height } = root.getBoundingClientRect();
        return [width, height];
      };
      expect(drawn(), "none").toEqual([60, 60]);
      update({ size: 100 });
      expect(drawn(), "a number").toEqual([100, 100]);
      update({ size: "8rem" });
      expect(drawn(), "a length").toEqual([128, 128]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.size.variable",
    says: "--slider-size sets the diameter",
    about: "variable --slider-size",
    fixture: slider({ style: { "--slider-size": "80px" } }),
    assert: ({ root }) => {
      expect(computed(root, "width")).toBe("80px");
    },
  },
  {
    ...holds,
    id: "AngleSlider.thumb-size.length",
    says: "thumbSize gives the length of the thumb, a fifth of size unless given and no more than half of it",
    about: "prop thumbSize",
    fixture: slider({ size: 100 }),
    assert: ({ at, update }) => {
      const long = () => getComputedStyle(at(part("thumb")), "::before").height;
      expect(long(), "none").toBe("18px");
      update({ thumbSize: 30 });
      expect(long(), "30").toBe("28px");
      update({ thumbSize: 90 });
      expect(long(), "90").toBe("48px");
    },
  },
  {
    ...holds,
    id: "AngleSlider.thumb-size.variable",
    says: "--thumb-size sets the length of the thumb",
    about: "variable --thumb-size",
    fixture: slider({ style: { "--thumb-size": "20px" } }),
    assert: ({ at }) => {
      expect(getComputedStyle(at(part("thumb")), "::before").height).toBe("18px");
    },
  },
  {
    ...holds,
    id: "AngleSlider.hidden-input.props",
    says: "hiddenInputProps go on the hidden input, over what the component gives it",
    about: "prop hiddenInputProps",
    fixture: slider({ name: "angle", hiddenInputProps: { name: "turn", disabled: true } }),
    assert: ({ root }) => {
      expect([hiddenIn(root).name, hiddenIn(root).disabled]).toEqual(["turn", true]);
    },
  },
  {
    ...holds,
    id: "AngleSlider.accessibility.named",
    says: "axe finds nothing, at rest, with marks, read-only or disabled",
    about: "every part",
    fixture: slider({ defaultValue: 40 }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ marks: [{ value: 90, label: "E" }] });
      expect(await axe(), "marks").toEqual([]);
      update({ readOnly: true });
      expect(await axe(), "read-only").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
];

export const angleSliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "AngleSlider",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("AngleSlider", withEveryPart),
    ...keyEntries,
    ...valueEntries,
    ...shownEntries,
  ],
};
