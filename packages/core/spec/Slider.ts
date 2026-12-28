import { expect } from "vite-plus/test";
import {
  computed,
  fixture,
  painted,
  radiusLengths,
  systemColor,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "autoContrast",
    "color",
    "defaultValue",
    "disabled",
    "domain",
    "hiddenInputProps",
    "inverted",
    "label",
    "labelAlwaysOn",
    "labelTransitionProps",
    "largeStep",
    "marks",
    "max",
    "min",
    "name",
    "onChange",
    "onChangeEnd",
    "orientation",
    "precision",
    "radius",
    "restrictToMarks",
    "scale",
    "showLabelOnHover",
    "size",
    "startPointValue",
    "step",
    "thumbChildren",
    "thumbLabel",
    "thumbProps",
    "thumbSize",
    "thumbValueText",
    "value",
    "variant",
  ],
  parts: [
    "root",
    "label",
    "thumb",
    "trackContainer",
    "track",
    "bar",
    "markWrapper",
    "mark",
    "markLabel",
  ],
  variables: [
    "--slider-size",
    "--slider-color",
    "--slider-contrast-color",
    "--slider-radius",
    "--slider-thumb-size",
  ],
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
};

const slider = (props: PropsOf<"Slider"> = {}) =>
  fixture("Slider", { thumbLabel: "Volume", ...props });
const withEveryPart = (props: Props) =>
  unbuilt("Slider", { labelAlwaysOn: true, marks: [{ value: 0, label: "Off" }], ...props });

const part = (name: string) => ({ part: name });
const thumbOf = ({ at }: Pick<Rendered, "at">) => at(part("thumb"));
const aria = (rendered: Pick<Rendered, "at">, name: string) =>
  thumbOf(rendered).getAttribute(`aria-${name}`);
const now = (rendered: Pick<Rendered, "at">) => Number(aria(rendered, "valuenow"));

const settled = () => new Promise((resolve) => setTimeout(resolve));

async function press(element: Element, key: string, modifiers: KeyboardEventInit = {}) {
  const event = new KeyboardEvent("keydown", {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  element.dispatchEvent(event);
  await settled();
  return event.defaultPrevented;
}

const later = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function dragTo({ at }: Pick<Rendered, "at">, share: number, button = 0) {
  const area = at(part("trackContainer"));
  const { left, top, width, height } = area.getBoundingClientRect();
  const place = { clientX: left + width * share, clientY: top + height / 2 };
  area.dispatchEvent(
    new MouseEvent("mousedown", { ...place, button, bubbles: true, cancelable: true }),
  );
  await later();
  document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  await later();
}

const middleOf = (element: Element) => {
  const { left, width } = element.getBoundingClientRect();
  return left + width / 2;
};

const hiddenIn = (root: Element) => {
  const hidden = root.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (hidden === null) throw new Error("The root holds no hidden input.");
  return hidden;
};

type KeyCase = readonly [
  about: Entry["about"],
  says: string,
  props: PropsOf<"Slider">,
  keys: readonly string[],
  values: readonly number[],
];

const keyCases: readonly KeyCase[] = [
  [
    "prop step",
    "an arrow key moves by step",
    { defaultValue: 50, step: 5 },
    ["ArrowRight", "ArrowDown"],
    [55, 50],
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
    { defaultValue: 50, largeStep: 15 },
    ["PageUp", "PageDown"],
    [65, 50],
  ],
  [
    "prop max",
    "a key goes no further than the end, off the grid of step too",
    { defaultValue: 1, max: 1.05, step: 0.1 },
    ["ArrowRight", "Home", "End"],
    [1.05, 0, 1.05],
  ],
  [
    "prop min",
    "a step from a fraction keeps it",
    { defaultValue: 0.25, min: 0.25, max: 10.25, step: 0.5 },
    ["ArrowRight", "ArrowRight"],
    [0.75, 1.25],
  ],
  [
    "prop step",
    "a step adds no error of its own",
    { defaultValue: 0.1, step: 0.1 },
    ["ArrowRight", "ArrowRight"],
    [0.2, 0.3],
  ],
  [
    "prop step",
    "a step written with an exponent counts its decimals",
    { defaultValue: 0.0000101, min: 1e-7, max: 1, step: 1e-5 },
    ["ArrowLeft", "ArrowRight"],
    [1e-7, 0.0000101],
  ],
  [
    "prop largeStep",
    "a largeStep finer than step keeps its decimals",
    { defaultValue: 1, max: 10, largeStep: 0.25 },
    ["PageUp", "ArrowUp"],
    [1.25, 2.25],
  ],
  [
    "prop precision",
    "precision rounds what a key gives",
    { defaultValue: 1, max: 10, largeStep: 0.25, precision: 1 },
    ["PageUp"],
    [1.3],
  ],
  [
    "prop domain",
    "a key stays in the part of domain that min and max leave",
    { defaultValue: 50, min: 10, domain: [0, 60], step: 5 },
    ["End", "ArrowRight", "Home"],
    [60, 10],
  ],
  [
    "prop restrictToMarks",
    "a key goes from mark to mark",
    {
      defaultValue: 40,
      restrictToMarks: true,
      marks: [{ value: 80 }, { value: 20 }, { value: 60 }],
    },
    ["ArrowUp", "PageUp", "Home", "End"],
    [60, 80, 20, 80],
  ],
  [
    "prop restrictToMarks",
    "a key goes to no mark out of reach",
    {
      defaultValue: 40,
      max: 70,
      restrictToMarks: true,
      marks: [{ value: 80 }, { value: 20 }, { value: 60 }],
    },
    ["End", "Home"],
    [60, 20],
  ],
];

const keyEntries: readonly Entry[] = keyCases.map(([about, says, props, keys, values], index) => ({
  ...holds,
  id: `Slider.keys.case-${index + 1}`,
  says,
  about,
  fixture: slider({ ...props, ...hears }),
  assert: async (rendered) => {
    heard.length = 0;
    for (const key of keys)
      expect(await press(thumbOf(rendered), key), `${key} is taken`).toBe(true);
    expect(heard.filter((call) => call.startsWith("change"))).toEqual(
      values.map((value) => `change ${value}`),
    );
  },
}));

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Slider.value.start",
    says: "the slider starts at defaultValue, else at 0, each kept within min and max",
    about: "prop defaultValue",
    fixture: slider(),
    assert: (rendered) => {
      expect(now(rendered), "none").toBe(0);
      const starts = [
        [{ min: 20 }, 20],
        [{ defaultValue: 30 }, 30],
        [{ defaultValue: 300 }, 100],
        [{ defaultValue: -3 }, 0],
      ] as const;
      for (const [props, value] of starts) {
        const { unmount } = rendered.beside(slider({ thumbLabel: "Beside", ...props }));
        const beside = document.querySelector('[aria-label="Beside"]');
        expect(beside?.getAttribute("aria-valuenow"), JSON.stringify(props)).toBe(String(value));
        unmount();
      }
    },
  },
  {
    ...holds,
    id: "Slider.value.follows",
    says: "the slider follows value, shown within min and max",
    about: "prop value",
    fixture: slider({ value: 20 }),
    assert: (rendered) => {
      expect(now(rendered), "20").toBe(20);
      rendered.update({ value: 70 });
      expect(now(rendered), "70").toBe(70);
      rendered.update({ value: 170 });
      expect(now(rendered), "170").toBe(100);
      rendered.update({ max: 150 });
      expect(now(rendered), "a later max").toBe(150);
    },
  },
  {
    ...holds,
    id: "Slider.value.snaps",
    says: "a drag snaps to step, counted from the start of domain, and stays in reach",
    about: "prop domain",
    fixture: slider({ step: 30, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.5);
      rendered.update({ domain: [10, 110] });
      await dragTo(rendered, 0.5);
      await dragTo(rendered, 1);
      expect(heard.filter((call) => call.startsWith("end"))).toEqual([
        "end 60",
        "end 70",
        "end 100",
      ]);
    },
  },
  {
    ...holds,
    id: "Slider.value.nearest-mark",
    says: "with restrictToMarks a drag goes to the mark nearest to the pointer, whatever step is",
    about: "prop restrictToMarks",
    fixture: slider({
      step: 50,
      restrictToMarks: true,
      marks: [{ value: 90 }, { value: 10 }, { value: 30, hidden: true }],
      ...hears,
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.24);
      await dragTo(rendered, 1);
      expect(heard.filter((call) => call.startsWith("end"))).toEqual(["end 30", "end 90"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.no-mark",
    says: "with restrictToMarks and no mark in reach nothing moves, and a key keeps what the browser does with it",
    about: "prop restrictToMarks",
    fixture: slider({ defaultValue: 40, restrictToMarks: true, marks: [{ value: 400 }], ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      expect(await press(thumbOf(rendered), "ArrowUp"), "the key is taken").toBe(false);
      await dragTo(rendered, 1);
      expect([now(rendered), heard]).toEqual([40, []]);
    },
  },
  {
    ...holds,
    id: "Slider.value.other-keys",
    says: "a key that moves nothing is left to the browser",
    about: "part thumb",
    fixture: slider({ defaultValue: 40, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      const taken = await Promise.all(
        ["a", "Enter", "Tab", "toString"].map((key) => press(thumbOf(rendered), key)),
      );
      expect(taken).toEqual([false, false, false, false]);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "Slider.value.shortcuts",
    says: "an arrow key with Alt, Control or Meta is left to the browser, and with Shift moves by largeStep",
    about: "prop largeStep",
    fixture: slider({ defaultValue: 40, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
        const taken = await press(thumbOf(rendered), "ArrowLeft", { [modifier]: true });
        expect(taken, modifier).toBe(false);
      }
      expect(heard, "with a modifier").toEqual([]);
      await press(thumbOf(rendered), "ArrowLeft", { shiftKey: true });
      expect(heard, "with Shift").toEqual(["change 30", "end 30"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.off-the-grid",
    says: "a drag to the end goes to the step nearest to it, which need not be max, and no further than max",
    about: "prop max",
    fixture: slider({ step: 30, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 1);
      rendered.update({ step: 40 });
      await dragTo(rendered, 1);
      expect(heard).toEqual(["change 90", "end 90", "change 100", "end 100"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.other-buttons",
    says: "a press of another button than the main one moves nothing",
    about: "part trackContainer",
    fixture: slider(hears),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.5, 2);
      await dragTo(rendered, 0.5, 1);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "Slider.value.scale",
    says: "scale changes what the label, the form and assistive technology get, and not what onChange gets",
    about: "prop scale",
    fixture: slider({
      defaultValue: 3,
      min: 1,
      max: 10,
      scale: (value) => 2 ** value,
      labelAlwaysOn: true,
      thumbValueText: (value) => `${value} KB`,
      ...hears,
    }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(thumbOf(rendered), "ArrowUp");
      expect(heard).toEqual(["change 4", "end 4"]);
      expect(rendered.at(part("label")).textContent, "the label").toBe("16");
      expect(hiddenIn(rendered.root).value, "the form").toBe("16");
      expect(
        ["valuemin", "valuenow", "valuemax", "valuetext"].map((name) => aria(rendered, name)),
      ).toEqual(["2", "16", "1024", "16 KB"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.form",
    says: "a form gets the value under name",
    about: "prop name",
    fixture: slider({ defaultValue: 40, name: "volume" }),
    assert: ({ root }) => {
      const { name, value } = hiddenIn(root);
      expect({ name, value }).toEqual({ name: "volume", value: "40" });
    },
  },
  {
    ...holds,
    id: "Slider.value.hidden-input",
    says: "hiddenInputProps go on the input that carries the value in a form",
    about: "prop hiddenInputProps",
    fixture: slider({ name: "volume", hiddenInputProps: { id: "carrier", disabled: true } }),
    assert: ({ root }) => {
      const { id, name, disabled } = hiddenIn(root);
      expect({ id, name, disabled }).toEqual({ id: "carrier", name: "volume", disabled: true });
    },
  },
  {
    ...holds,
    id: "Slider.value.told-of-a-change",
    says: "onChange gets each new value, and where the slider keeps the value itself is not called for the one it has",
    about: "prop onChange",
    fixture: slider({ defaultValue: 99, onChange: hears.onChange }),
    assert: async (rendered) => {
      heard.length = 0;
      await press(thumbOf(rendered), "ArrowUp");
      await press(thumbOf(rendered), "ArrowUp");
      expect(heard).toEqual(["change 100"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.told-of-the-end",
    says: "onChangeEnd gets the value once a drag ends, after its last onChange",
    about: "prop onChangeEnd",
    fixture: slider(hears),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.3);
      expect(heard).toEqual(["change 30", "end 30"]);
    },
  },
  {
    ...holds,
    id: "Slider.value.text",
    says: "thumbValueText is what assistive technology reads as the value, text or a function of it",
    about: "prop thumbValueText",
    fixture: slider({ defaultValue: 40 }),
    assert: (rendered) => {
      expect(aria(rendered, "valuetext"), "none").toBeNull();
      rendered.update({ thumbValueText: "Quiet" });
      expect(aria(rendered, "valuetext"), "text").toBe("Quiet");
      rendered.update({ thumbValueText: (value: number) => `${value} dB` });
      expect(aria(rendered, "valuetext"), "a function").toBe("40 dB");
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    id: "Slider.inverted.forced-colors",
    says: "with forced colours the filled side of the track takes the system's colour for what is selected, on the other side of the thumb when inverted, and a mark the colour that shows on its side",
    about: "prop inverted",
    fixture: slider({ defaultValue: 40, marks: [{ value: 20 }] }),
    media: { forcedColors: true },
    assert: ({ at, update }) => {
      const fills = () => ({
        bar: getComputedStyle(at(part("bar"))).backgroundColor,
        track: getComputedStyle(at(part("track")), "::before").backgroundColor,
        mark: getComputedStyle(at(part("mark"))).backgroundColor,
      });
      const filled = systemColor("Highlight");
      const rest = systemColor("Canvas");
      expect(fills(), "before the thumb").toEqual({
        bar: filled,
        track: rest,
        mark: systemColor("HighlightText"),
      });
      update({ inverted: true });
      expect(fills(), "after the thumb").toEqual({
        bar: rest,
        track: filled,
        mark: systemColor("CanvasText"),
      });
    },
    ...holds,
  },
  {
    ...holds,
    id: "Slider.look.places",
    says: "the thumb, the marks and the end of the bar stand where their values are between the ends of domain",
    about: "prop marks",
    fixture: slider({ domain: [0, 200], defaultValue: 50, marks: [{ value: 50, label: "Here" }] }),
    assert: ({ at }) => {
      const { left, width } = at(part("track")).getBoundingClientRect();
      const place = left + width / 4;
      for (const name of ["thumb", "mark", "markLabel"]) {
        expect(middleOf(at(part(name))), name).toBeCloseTo(place, 0);
      }
      expect(at(part("bar")).getBoundingClientRect().right, "bar").toBeCloseTo(place + 12, 0);
    },
  },
  {
    ...holds,
    id: "Slider.look.start-point",
    says: "startPointValue is the other end of the bar, and the marks between are filled; inverted leaves it out",
    about: "prop startPointValue",
    fixture: slider({
      min: -100,
      defaultValue: -50,
      startPointValue: 0,
      marks: [{ value: -75 }, { value: -25 }, { value: 25 }],
    }),
    assert: ({ at, all, update }) => {
      const filled = () => all(part("mark")).map((mark) => mark.hasAttribute("data-filled"));
      const { left, width } = at(part("track")).getBoundingClientRect();
      const bar = at(part("bar")).getBoundingClientRect();
      expect(bar.left, "from the value").toBeCloseTo(left + width / 4 - 12, 0);
      expect(bar.right, "to the start point").toBeCloseTo(left + width / 2 + 12, 0);
      expect(filled(), "between").toEqual([false, true, false]);
      update({ inverted: true });
      expect(filled(), "inverted").toEqual([false, true, true]);
      expect(at(part("bar")).getBoundingClientRect().left, "inverted").toBeCloseTo(left - 12, 0);
    },
  },
  {
    ...holds,
    id: "Slider.look.marks",
    says: "the marks up to the value are filled, in the values before scale, and a hidden one is not drawn",
    about: "part mark",
    fixture: slider({
      defaultValue: 50,
      scale: (value) => value / 100,
      marks: [{ value: 50 }, { value: 60 }, { value: 10, hidden: true }],
    }),
    assert: ({ all }) => {
      expect(all(part("mark")).map((mark) => mark.hasAttribute("data-filled"))).toEqual([
        true,
        false,
      ]);
    },
  },
  {
    ...holds,
    id: "Slider.look.colours",
    says: "color is the colour of the bar and the ring of the thumb, and inverted swaps the bar and the track",
    about: "prop color",
    fixture: slider({ color: "salmon" }),
    assert: ({ at, container, update }) => {
      const of = (name: string, pseudo?: string) =>
        getComputedStyle(at(part(name)), pseudo).backgroundColor;
      const track = of("track", "::before");
      const salmon = painted(container, testColours.salmon);
      expect([of("bar"), of("thumb")], "color").toEqual([salmon, salmon]);
      update({ inverted: true });
      expect([of("bar"), of("track", "::before")], "inverted").toEqual([track, salmon]);
    },
  },
  {
    ...holds,
    id: "Slider.look.variants",
    says: "each variant draws another thumb: light in a ring of the colour, the colour in a light ring, and white with no ring",
    about: "prop variant",
    fixture: slider({ color: "salmon", autoContrast: false }),
    assert: ({ at, update }) => {
      const drawn = () => {
        const thumb = at(part("thumb"));
        return [undefined, "::before"].map(
          (pseudo) => getComputedStyle(thumb, pseudo).backgroundColor,
        );
      };
      const white = "rgb(255, 255, 255)";
      expect(drawn(), "default").toEqual([testColours.salmon, white]);
      update({ variant: "filled" });
      expect(drawn(), "filled").toEqual([white, testColours.salmon]);
      update({ variant: "white" });
      expect(drawn(), "white").toEqual(["rgba(0, 0, 0, 0)", white]);
    },
  },
  {
    ...holds,
    id: "Slider.look.contrast",
    says: "the light part of the thumb is black on a light color, and the theme's white with autoContrast off",
    about: "prop autoContrast",
    fixture: slider({ color: "yellow" }),
    assert: ({ at, update }) => {
      const pill = () => getComputedStyle(at(part("thumb")), "::before").backgroundColor;
      const clear = pill();
      update({ autoContrast: false });
      expect(pill(), "off").toBe("rgb(255, 255, 255)");
      expect(clear, "on").not.toBe(pill());
    },
  },
  {
    ...holds,
    id: "Slider.look.sizes",
    says: "size is the thickness of the track and the thumb",
    about: "prop size",
    fixture: slider(),
    assert: ({ at, update }) => {
      const thick = () => ["track", "thumb"].map((name) => computed(at(part(name)), "height"));
      expect(thick(), "no size").toEqual(["20px", "20px"]);
      const sizes = {
        xs: "12px",
        sm: "16px",
        md: "20px",
        lg: "24px",
        xl: "28px",
        30: "30px",
        "2rem": "32px",
      };
      for (const [size, length] of Object.entries(sizes)) {
        update({ size: size === "30" ? 30 : size });
        expect(thick(), size).toEqual([length, length]);
      }
    },
  },
  {
    ...holds,
    id: "Slider.look.thumb-size",
    says: "thumbSize is the thickness of the thumb alone, which is 1.4 times as long",
    about: "prop thumbSize",
    fixture: slider({ size: "xs", thumbSize: 25 }),
    assert: ({ at }) => {
      expect(computed(at(part("track")), "height"), "track").toBe("12px");
      const thumb = at(part("thumb"));
      expect([computed(thumb, "height"), computed(thumb, "width")]).toEqual(["25px", "35px"]);
    },
  },
  {
    ...holds,
    id: "Slider.look.radius",
    says: "radius rounds the track, the bar and the thumb, xl unless given",
    about: "prop radius",
    fixture: slider(),
    assert: ({ at, update }) => {
      const corners = () => [
        getComputedStyle(at(part("track")), "::before").borderTopLeftRadius,
        computed(at(part("bar")), "border-top-left-radius"),
        computed(at(part("thumb")), "border-top-left-radius"),
      ];
      expect(corners(), "no radius").toEqual(Array(3).fill(radiusLengths.xl));
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(corners(), radius).toEqual(Array(3).fill(length));
      }
    },
  },
  {
    ...holds,
    id: "Slider.look.pointer-area",
    says: "the area that takes a press is at least 24px thick at the smallest size",
    about: "part trackContainer",
    fixture: slider({ size: "xs" }),
    assert: ({ at }) => {
      expect(computed(at(part("trackContainer")), "height")).toBe("24px");
    },
  },
  {
    ...holds,
    id: "Slider.look.disabled",
    says: "disabled dims the track and the thumb and takes the thumb out of the tab order",
    about: "prop disabled",
    fixture: slider({ disabled: true }),
    assert: (rendered) => {
      const thumb = thumbOf(rendered);
      expect(computed(rendered.at(part("trackContainer")), "opacity")).toBe("0.5");
      expect([thumb.tabIndex, thumb.getAttribute("aria-disabled")], "disabled").toEqual([
        -1,
        "true",
      ]);
      rendered.update({ disabled: false });
      expect([thumb.tabIndex, thumb.getAttribute("aria-disabled")], "enabled").toEqual([0, null]);
    },
  },
];

type VariableCase = readonly [
  variable: (typeof reference)["variables"][number],
  says: string,
  given: string,
  read: (rendered: Pick<Rendered, "at">) => string,
];

const backgroundOf = (element: Element, pseudo?: string) =>
  getComputedStyle(element, pseudo).backgroundColor;

const variableCases: readonly VariableCase[] = [
  [
    "--slider-size",
    "thickness of the track",
    "18px",
    ({ at }) => computed(at(part("track")), "height"),
  ],
  [
    "--slider-thumb-size",
    "thickness of the thumb",
    "22px",
    (rendered) => computed(thumbOf(rendered), "height"),
  ],
  [
    "--slider-radius",
    "corners of the bar",
    "3px",
    ({ at }) => computed(at(part("bar")), "border-top-left-radius"),
  ],
  [
    "--slider-color",
    "colour of the bar",
    testColours.salmon,
    ({ at }) => backgroundOf(at(part("bar"))),
  ],
  [
    "--slider-contrast-color",
    "colour of the light part of the thumb",
    testColours.salmon,
    (rendered) => backgroundOf(thumbOf(rendered), "::before"),
  ],
];

const variableEntries: readonly Entry[] = variableCases.map(([variable, says, given, read]) => ({
  ...holds,
  id: `Slider.variables.${variable.slice(2)}`,
  says: `${variable} on the root is the ${says}`,
  about: `variable ${variable}`,
  fixture: slider({ style: { [variable]: given } }),
  assert: (rendered) => {
    expect(read(rendered)).toBe(given);
  },
}));

const labelEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Slider.label.content",
    says: "the label is the value unless label is given, a function of it or null for none",
    about: "prop label",
    fixture: slider({ defaultValue: 40, labelAlwaysOn: true }),
    assert: ({ all, update }) => {
      const texts = () => all(part("label")).map((label) => label.textContent);
      expect(texts(), "no label").toEqual(["40"]);
      update({ label: (value: number) => `${value} %` });
      expect(texts(), "a function").toEqual(["40 %"]);
      update({ label: "Loud" });
      expect(texts(), "text").toEqual(["Loud"]);
      update({ label: null });
      expect(texts(), "null").toEqual([]);
      update({ label: () => null });
      expect(texts(), "a function that gives none").toEqual([]);
    },
  },
  {
    ...holds,
    id: "Slider.label.always",
    says: "the label shows at rest with labelAlwaysOn, and only then",
    about: "prop labelAlwaysOn",
    fixture: slider(),
    assert: async ({ all, update }) => {
      const shown = () => all(part("label")).length;
      expect(shown(), "off").toBe(0);
      update({ labelAlwaysOn: true });
      await expect.poll(shown).toBe(1);
    },
  },
  {
    ...holds,
    id: "Slider.label.transition",
    says: "the label comes in with the transition of labelTransitionProps",
    about: "prop labelTransitionProps",
    fixture: slider({ labelTransitionProps: { transition: "pop", duration: 5000 } }),
    assert: async ({ at, all, update }) => {
      update({ labelAlwaysOn: true });
      await expect.poll(() => all(part("label")).length).toBe(1);
      expect(computed(at(part("label")), "transition-duration")).toContain("5s");
    },
  },
  {
    ...holds,
    id: "Slider.label.hover",
    says: "the label shows while the pointer is on the track, unless showLabelOnHover is false",
    about: "prop showLabelOnHover",
    fixture: slider(),
    assert: async ({ at, all, update }) => {
      const area = at(part("trackContainer"));
      const shown = () => all(part("label")).length;
      expect(shown(), "at rest").toBe(0);
      area.dispatchEvent(new MouseEvent("mouseenter"));
      await expect.poll(shown).toBe(1);
      update({ showLabelOnHover: false });
      await expect.poll(shown).toBe(0);
    },
  },
];

const thumbEntries: readonly Entry[] = [
  {
    ...holds,
    id: "Slider.thumb.names",
    says: "aria-label, aria-labelledby and aria-describedby go on the thumb, and thumbLabel takes the place of a name",
    about: "prop thumbLabel",
    fixture: fixture("Slider", { "aria-label": "Volume", "aria-describedby": "hint" }),
    assert: ({ root, at, update }) => {
      const read = () => ["label", "labelledby", "describedby"].map((name) => aria({ at }, name));
      expect(read(), "aria-label").toEqual(["Volume", null, "hint"]);
      update({ "aria-labelledby": "title" });
      expect(read(), "aria-labelledby").toEqual(["Volume", "title", "hint"]);
      update({ thumbLabel: "Loudness" });
      expect(read(), "thumbLabel").toEqual(["Loudness", null, "hint"]);
      expect(root.getAttributeNames().filter((name) => name.startsWith("aria-"))).toEqual([]);
    },
  },
  {
    ...holds,
    id: "Slider.thumb.range",
    says: "the thumb is a slider from one end of domain to the other, with its orientation",
    about: "prop orientation",
    fixture: slider({ domain: [-10, 90] }),
    assert: (rendered) => {
      const read = () =>
        ["valuemin", "valuemax", "orientation"].map((name) => aria(rendered, name));
      expect(thumbOf(rendered).getAttribute("role")).toBe("slider");
      expect(read(), "horizontal").toEqual(["-10", "90", "horizontal"]);
      rendered.update({ orientation: "vertical" });
      expect(read(), "vertical").toEqual(["-10", "90", "vertical"]);
      expect(computed(rendered.at(part("trackContainer")), "width"), "thick").toBe("24px");
    },
  },
  {
    ...holds,
    id: "Slider.thumb.props",
    says: "thumbProps go on the thumb with their class and style",
    about: "prop thumbProps",
    fixture: slider({
      thumbProps: { id: "handle", class: "mine", style: { "z-index": "7" }, title: "Drag" },
    }),
    assert: (rendered) => {
      const thumb = thumbOf(rendered);
      expect([thumb.id, thumb.title]).toEqual(["handle", "Drag"]);
      expect(thumb.classList.contains("mine"), "its class").toBe(true);
      expect(computed(thumb, "z-index"), "its style").toBe("7");
    },
  },
  {
    ...holds,
    id: "Slider.thumb.given-names",
    says: "a name, a description and a value text in thumbProps stand where the slider has none of its own",
    about: "prop thumbProps",
    fixture: fixture("Slider", {
      thumbProps: { "aria-label": "Volume", "aria-describedby": "hint", "aria-valuetext": "Quiet" },
    }),
    assert: ({ at, update }) => {
      const read = () => ["label", "describedby", "valuetext"].map((name) => aria({ at }, name));
      expect(read(), "given").toEqual(["Volume", "hint", "Quiet"]);
      update({ thumbLabel: "Loudness", "aria-describedby": "own", thumbValueText: "Loud" });
      expect(read(), "its own").toEqual(["Loudness", "own", "Loud"]);
      update({ thumbProps: { "aria-labelledby": "title" } });
      expect(aria({ at }, "labelledby"), "beside thumbLabel").toBeNull();
    },
  },
  {
    ...holds,
    id: "Slider.thumb.children",
    says: "thumbChildren stand in the thumb, in a colour that shows with forced colours too",
    about: "prop thumbChildren",
    fixture: slider({ thumbChildren: "+" }),
    media: { forcedColors: true },
    assert: (rendered) => {
      const thumb = thumbOf(rendered);
      expect(thumb.textContent).toBe("+");
      expect(computed(thumb, "color"), "its text").toBe(systemColor("Canvas"));
      expect(backgroundOf(thumb, "::before"), "under it").toBe(systemColor("CanvasText"));
    },
  },
  {
    ...holds,
    id: "Slider.thumb.accessible",
    says: "axe finds nothing, at rest, with marks and a label, vertical or disabled",
    about: "every part",
    fixture: slider({ defaultValue: 40 }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ labelAlwaysOn: true, marks: [{ value: 20, label: "20" }] });
      expect(await axe(), "marks and a label").toEqual([]);
      update({ orientation: "vertical" });
      expect(await axe(), "vertical").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
];

export const sliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Slider",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Slider", withEveryPart),
    ...keyEntries,
    ...valueEntries,
    ...lookEntries,
    ...variableEntries,
    ...labelEntries,
    ...thumbEntries,
  ],
};
