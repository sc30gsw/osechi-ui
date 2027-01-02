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
import { dragTo, middleOf, part, press } from "#/spec/slider-acts.ts";
import { sliderEntries, sliderReference } from "#/spec/slider-shared.ts";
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
    "look",
    "marks",
    "max",
    "maxRange",
    "min",
    "minRange",
    "name",
    "onChange",
    "onChangeEnd",
    "orientation",
    "precision",
    "pushOnOverlap",
    "radius",
    "restrictToMarks",
    "scale",
    "showLabelOnHover",
    "size",
    "step",
    "thumbChildren",
    "thumbFromLabel",
    "thumbLabel",
    "thumbProps",
    "thumbSize",
    "thumbToLabel",
    "thumbValueText",
    "value",
    "variant",
  ],
  parts: sliderReference.parts,
  variables: sliderReference.variables,
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;
type Pair = readonly [from: number, to: number];

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const holds = { status: "holds" } as const;

const heard: string[] = [];
const hears = {
  onChange: (value: Pair) => void heard.push(`change ${value.join(" to ")}`),
  onChangeEnd: (value: Pair) => void heard.push(`end ${value.join(" to ")}`),
};

const range = (props: PropsOf<"RangeSlider"> = {}) =>
  fixture("RangeSlider", { thumbFromLabel: "Lowest", thumbToLabel: "Highest", ...props });
const withEveryPart = (props: Props) =>
  unbuilt("RangeSlider", { labelAlwaysOn: true, marks: [{ value: 0, label: "Off" }], ...props });

const read = ({ all }: Pick<Rendered, "all">, name: string) =>
  all(part("thumb")).map((thumb) => thumb.getAttribute(name));
const values = (rendered: Pick<Rendered, "all">) => read(rendered, "aria-valuenow").map(Number);
const inputsIn = (root: Element) => [
  ...root.querySelectorAll<HTMLInputElement>('input[type="hidden"]'),
];

type KeyCase = readonly [
  about: Entry["about"],
  says: string,
  props: PropsOf<"RangeSlider">,
  keys: readonly (readonly [thumb: 0 | 1, key: string])[],
  pairs: readonly Pair[],
];

const marks = [{ value: 20 }, { value: 50 }, { value: 80 }];

const keyCases: readonly KeyCase[] = [
  [
    "prop step",
    "an arrow key moves its own thumb by step",
    { defaultValue: [20, 60], step: 5 },
    [
      [0, "ArrowRight"],
      [1, "ArrowDown"],
    ],
    [
      [25, 60],
      [25, 55],
    ],
  ],
  [
    "prop largeStep",
    "a page key moves its own thumb by largeStep",
    { defaultValue: [20, 60], largeStep: 15 },
    [
      [0, "PageUp"],
      [1, "PageUp"],
    ],
    [
      [35, 60],
      [35, 75],
    ],
  ],
  [
    "prop max",
    "Home and End take a thumb to its end of the track, or to minRange from the other thumb",
    { defaultValue: [20, 60] },
    [
      [0, "End"],
      [1, "End"],
      [1, "Home"],
      [0, "Home"],
    ],
    [
      [50, 60],
      [50, 100],
      [50, 60],
      [0, 60],
    ],
  ],
  [
    "prop minRange",
    "a thumb pushes the other one along at minRange, and stops where that one is at the end",
    { defaultValue: [80, 90], step: 5 },
    [
      [0, "ArrowRight"],
      [0, "ArrowRight"],
      [0, "ArrowRight"],
    ],
    [
      [85, 95],
      [90, 100],
    ],
  ],
  [
    "prop maxRange",
    "a thumb pulls the other one along at maxRange",
    { defaultValue: [20, 40], maxRange: 20, step: 5 },
    [
      [1, "ArrowRight"],
      [0, "ArrowLeft"],
    ],
    [
      [25, 45],
      [20, 40],
    ],
  ],
  [
    "prop pushOnOverlap",
    "with pushOnOverlap off a thumb stops at minRange and at maxRange",
    { defaultValue: [20, 35], maxRange: 20, pushOnOverlap: false, step: 5 },
    [
      [0, "ArrowRight"],
      [0, "ArrowRight"],
      [1, "ArrowRight"],
      [1, "ArrowRight"],
      [1, "ArrowRight"],
    ],
    [
      [25, 35],
      [25, 40],
      [25, 45],
    ],
  ],
  [
    "prop precision",
    "precision rounds what a key gives",
    { defaultValue: [1, 5], max: 10, minRange: 1, largeStep: 0.25, precision: 1 },
    [[0, "PageUp"]],
    [[1.3, 5]],
  ],
  [
    "prop min",
    "a key stays within min",
    { defaultValue: [12, 60], min: 10, step: 5 },
    [[0, "ArrowLeft"]],
    [[10, 60]],
  ],
  [
    "prop domain",
    "a key stays in the part of domain that min and max leave",
    { defaultValue: [20, 50], min: 10, domain: [0, 60] },
    [
      [1, "End"],
      [0, "Home"],
    ],
    [
      [20, 60],
      [10, 60],
    ],
  ],
  [
    "prop restrictToMarks",
    "a key goes from mark to mark, and pushes the other thumb to the next one",
    { defaultValue: [20, 50], restrictToMarks: true, marks },
    [
      [0, "ArrowRight"],
      [1, "Home"],
    ],
    [[50, 80]],
  ],
];

const keyEntries: readonly Entry[] = keyCases.map(([about, says, props, keys, pairs], index) => ({
  ...holds,
  id: `RangeSlider.keys.case-${index + 1}`,
  says,
  about,
  fixture: range({ ...props, ...hears }),
  assert: async ({ all }) => {
    heard.length = 0;
    for (const [thumb, key] of keys) {
      const on = all(part("thumb"))[thumb];
      expect(on && (await press(on, key)), `${key} is taken`).toBe(true);
    }
    expect(heard.filter((call) => call.startsWith("change"))).toEqual(
      pairs.map((pair) => `change ${pair.join(" to ")}`),
    );
  },
}));

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "RangeSlider.value.start",
    says: "the thumbs start at defaultValue, else at min and max, each kept within them",
    about: "prop defaultValue",
    fixture: range({ min: 10, max: 90 }),
    assert: (rendered) => {
      expect(values(rendered), "none").toEqual([10, 90]);
      const starts = [
        [{ defaultValue: [30, 40] }, ["30", "40"]],
        [{ defaultValue: [-3, 300] }, ["0", "100"]],
        [{ defaultValue: [40, 30] }, ["30", "40"]],
      ] as const;
      for (const [props, pair] of starts) {
        const { unmount } = rendered.beside(
          fixture("RangeSlider", { thumbLabel: "Beside", ...props }),
        );
        const beside = [...document.querySelectorAll('[aria-label="Beside"]')];
        expect(
          beside.map((thumb) => thumb.getAttribute("aria-valuenow")),
          JSON.stringify(props),
        ).toEqual(pair);
        unmount();
      }
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.follows",
    says: "the thumbs follow value, shown within min and max",
    about: "prop value",
    fixture: range({ value: [20, 40] }),
    assert: (rendered) => {
      expect(values(rendered), "20 to 40").toEqual([20, 40]);
      rendered.update({ value: [70, 170] });
      expect(values(rendered), "70 to 170").toEqual([70, 100]);
      rendered.update({ max: 150 });
      expect(values(rendered), "a later max").toEqual([70, 150]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.nearest-thumb",
    says: "a press on the track takes the thumb nearest to it, the lower one half way",
    about: "part trackContainer",
    fixture: range({ defaultValue: [20, 60], ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.75);
      await dragTo(rendered, 0.1);
      rendered.update({ step: 5 });
      await dragTo(rendered, 0.4);
      expect(heard.filter((call) => call.startsWith("end"))).toEqual([
        "end 20 to 75",
        "end 10 to 75",
        "end 40 to 75",
      ]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.nearest-mark",
    says: "with restrictToMarks a drag goes to the mark nearest to the pointer, and the thumbs keep to different ones",
    about: "prop restrictToMarks",
    fixture: range({ defaultValue: [20, 50], restrictToMarks: true, marks, ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.9);
      await dragTo(rendered, 0.44);
      expect(heard.filter((call) => call.startsWith("end"))).toEqual([
        "end 20 to 80",
        "end 50 to 80",
      ]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.told-of-a-change",
    says: "onChange gets both values at each new one, and where the slider keeps them itself is not called for the ones it has",
    about: "prop onChange",
    fixture: range({ defaultValue: [20, 99], onChange: hears.onChange }),
    assert: async ({ all }) => {
      heard.length = 0;
      const [, upper] = all(part("thumb"));
      if (upper === undefined) throw new Error("There is no upper thumb.");
      await press(upper, "ArrowUp");
      await press(upper, "ArrowUp");
      expect(heard).toEqual(["change 20 to 100"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.told-of-the-end",
    says: "onChangeEnd gets both values once a drag ends, after its last onChange",
    about: "prop onChangeEnd",
    fixture: range({ defaultValue: [20, 60], ...hears }),
    assert: async (rendered) => {
      heard.length = 0;
      await dragTo(rendered, 0.3);
      expect(heard).toEqual(["change 30 to 60", "end 30 to 60"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.scale",
    says: "scale changes what the labels and assistive technology get, and neither what onChange gets nor what the form gets",
    about: "prop scale",
    fixture: range({
      defaultValue: [2, 4],
      max: 10,
      minRange: 1,
      scale: (value) => 2 ** value,
      labelAlwaysOn: true,
      ...hears,
    }),
    assert: async (rendered) => {
      heard.length = 0;
      const [lower] = rendered.all(part("thumb"));
      if (lower === undefined) throw new Error("There is no lower thumb.");
      await press(lower, "ArrowUp");
      expect(heard).toEqual(["change 3 to 4", "end 3 to 4"]);
      expect(rendered.all(part("label")).map((label) => label.textContent)).toEqual(["8", "16"]);
      expect(values(rendered)).toEqual([8, 16]);
      expect(inputsIn(rendered.root).map(({ value }) => value)).toEqual(["3", "4"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.form",
    says: "a form gets the lower value under name with _from after it, and the upper one with _to",
    about: "prop name",
    fixture: range({ defaultValue: [20, 60], name: "price" }),
    assert: ({ root, update }) => {
      const sent = () => inputsIn(root).map(({ name, value }) => `${name}=${value}`);
      expect(sent()).toEqual(["price_from=20", "price_to=60"]);
      update({ name: undefined });
      expect(sent(), "no name").toEqual(["=20", "=60"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.hidden-input",
    says: "hiddenInputProps go on both inputs that carry the values in a form",
    about: "prop hiddenInputProps",
    fixture: range({ name: "price", hiddenInputProps: { disabled: true } }),
    assert: ({ root }) => {
      expect(inputsIn(root).map(({ name, disabled }) => [name, disabled])).toEqual([
        ["price_from", true],
        ["price_to", true],
      ]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.value.text",
    says: "thumbValueText is what assistive technology reads as each value, text or a function of it",
    about: "prop thumbValueText",
    fixture: range({ defaultValue: [20, 60], thumbValueText: (value) => `${value} yen` }),
    assert: (rendered) => {
      expect(read(rendered, "aria-valuetext"), "a function").toEqual(["20 yen", "60 yen"]);
      rendered.update({ thumbValueText: "Cheap" });
      expect(read(rendered, "aria-valuetext"), "text").toEqual(["Cheap", "Cheap"]);
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    ...holds,
    id: "RangeSlider.look.places",
    says: "each thumb stands where its value is between the ends of domain, and the bar runs from one to the other",
    about: "part bar",
    fixture: range({ domain: [0, 200], defaultValue: [50, 100] }),
    assert: ({ at, all }) => {
      const { left, width } = at(part("track")).getBoundingClientRect();
      const places = [left + width / 4, left + width / 2] as const;
      const [lower, upper] = all(part("thumb")).map(middleOf);
      expect(lower, "lower").toBeCloseTo(places[0], 0);
      expect(upper, "upper").toBeCloseTo(places[1], 0);
      const bar = at(part("bar")).getBoundingClientRect();
      expect(bar.left, "the start of the bar").toBeCloseTo(places[0] - 12, 0);
      expect(bar.right, "the end of the bar").toBeCloseTo(places[1] + 12, 0);
    },
  },
  {
    ...holds,
    id: "RangeSlider.look.marks",
    says: "the marks from the lower value to the upper one are filled, or with inverted the others",
    about: "prop marks",
    fixture: range({
      defaultValue: [30, 60],
      marks: [{ value: 20 }, { value: 40 }, { value: 80 }],
    }),
    assert: ({ all, update }) => {
      const filled = () => all(part("mark")).map((mark) => mark.hasAttribute("data-filled"));
      expect(filled(), "between").toEqual([false, true, false]);
      update({ inverted: true });
      expect(filled(), "inverted").toEqual([true, false, true]);
    },
  },
];

const thumbEntries: readonly Entry[] = [
  {
    ...holds,
    id: "RangeSlider.label.content",
    says: "each label is the value of its thumb unless label is given, a function of it or null for none",
    about: "prop label",
    fixture: range({ defaultValue: [20, 60], labelAlwaysOn: true }),
    assert: ({ all, update }) => {
      const texts = () => all(part("label")).map((label) => label.textContent);
      expect(texts(), "no label").toEqual(["20", "60"]);
      update({ label: (value: number) => `¥${value}` });
      expect(texts(), "a function").toEqual(["¥20", "¥60"]);
      update({ label: null });
      expect(texts(), "null").toEqual([]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.both-names",
    says: "aria-label, aria-labelledby and aria-describedby go on both thumbs, and thumbLabel takes the place of a name",
    about: "prop thumbLabel",
    fixture: fixture("RangeSlider", { "aria-label": "Price", "aria-describedby": "hint" }),
    assert: ({ root, all, update }) => {
      expect(read({ all }, "aria-label"), "aria-label").toEqual(["Price", "Price"]);
      expect(read({ all }, "aria-describedby")).toEqual(["hint", "hint"]);
      update({ "aria-labelledby": "title", thumbLabel: "Cost" });
      expect(read({ all }, "aria-label"), "thumbLabel").toEqual(["Cost", "Cost"]);
      expect(read({ all }, "aria-labelledby"), "beside thumbLabel").toEqual([null, null]);
      expect(root.getAttributeNames().filter((name) => name.startsWith("aria-"))).toEqual([]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.from-name",
    says: "thumbFromLabel names the lower thumb, over thumbLabel",
    about: "prop thumbFromLabel",
    fixture: fixture("RangeSlider", { thumbLabel: "Price", thumbFromLabel: "Lowest" }),
    assert: (rendered) => {
      expect(read(rendered, "aria-label")).toEqual(["Lowest", "Price"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.to-name",
    says: "thumbToLabel names the upper thumb, over thumbLabel",
    about: "prop thumbToLabel",
    fixture: fixture("RangeSlider", { thumbLabel: "Price", thumbToLabel: "Highest" }),
    assert: (rendered) => {
      expect(read(rendered, "aria-label")).toEqual(["Price", "Highest"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.range",
    says: "each thumb is a slider from one end of domain to the other, with its orientation",
    about: "prop orientation",
    fixture: range({ domain: [-10, 90], orientation: "vertical" }),
    assert: (rendered) => {
      expect(read(rendered, "role")).toEqual(["slider", "slider"]);
      expect(read(rendered, "aria-valuemin")).toEqual(["-10", "-10"]);
      expect(read(rendered, "aria-valuemax")).toEqual(["90", "90"]);
      expect(read(rendered, "aria-orientation")).toEqual(["vertical", "vertical"]);
      expect(computed(rendered.at(part("trackContainer")), "width"), "thick").toBe("24px");
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.props",
    says: "thumbProps gives each thumb its own props, by 0 for the lower one and 1 for the upper one",
    about: "prop thumbProps",
    fixture: range({ thumbProps: (index) => ({ id: `thumb-${index}`, class: "mine" }) }),
    assert: ({ all }) => {
      expect(all(part("thumb")).map(({ id }) => id)).toEqual(["thumb-0", "thumb-1"]);
      expect(all(part("thumb")).every(({ classList }) => classList.contains("mine"))).toBe(true);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.children",
    says: "thumbChildren stand in both thumbs, and an array gives each its own",
    about: "prop thumbChildren",
    fixture: range({ thumbChildren: "+" }),
    assert: ({ all, update }) => {
      const texts = () => all(part("thumb")).map(({ textContent }) => textContent);
      expect(texts(), "both").toEqual(["+", "+"]);
      update({ thumbChildren: ["<", ">"] });
      expect(texts(), "an array").toEqual(["<", ">"]);
    },
  },
  {
    ...holds,
    id: "RangeSlider.thumb.accessible",
    says: "axe finds nothing, at rest, with marks and labels, vertical or disabled",
    about: "every part",
    fixture: range({ defaultValue: [20, 60] }),
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ labelAlwaysOn: true, marks: [{ value: 40, label: "40" }] });
      expect(await axe(), "marks and labels").toEqual([]);
      update({ orientation: "vertical" });
      expect(await axe(), "vertical").toEqual([]);
      update({ disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
];

export const rangeSliderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "RangeSlider",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("RangeSlider", withEveryPart),
    ...keyEntries,
    ...valueEntries,
    ...lookEntries,
    ...sliderEntries("RangeSlider", { thumbs: 2, start: [10, 40] }),
    ...thumbEntries,
  ],
};
