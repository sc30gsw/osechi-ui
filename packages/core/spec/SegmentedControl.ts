import { expect } from "vite-plus/test";
import { computed, fixture, painted, testColours, unbuilt } from "#/spec/fixtures.ts";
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
    "data",
    "defaultValue",
    "disabled",
    "fullWidth",
    "name",
    "onChange",
    "orientation",
    "radius",
    "readOnly",
    "size",
    "transitionDuration",
    "transitionTimingFunction",
    "value",
    "withItemsBorders",
  ],
  parts: ["root", "input", "label", "control", "indicator", "innerLabel"],
  variables: [
    "--sc-radius",
    "--sc-color",
    "--sc-font-size",
    "--sc-padding",
    "--sc-shadow",
    "--sc-transition-duration",
    "--sc-transition-timing-function",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const holds = { status: "holds" } as const;

const days = ["Day", "Week", "Month"];
const weekOff = ["Day", { value: "Week", label: "Week", disabled: true }, "Month"];

const segments = (props: Partial<PropsOf<"SegmentedControl">> = {}) =>
  fixture("SegmentedControl", { "aria-label": "View", data: days, ...props });
const withEveryPart = (props: Props) =>
  unbuilt("SegmentedControl", { "aria-label": "View", data: days, ...props });

const part = (name: string) => ({ part: name });

type Shown = Pick<Rendered, "all">;

const radiosOf = ({ all }: Shown) => all(part("input")) as HTMLInputElement[];
const chosenIn = (rendered: Shown) => radiosOf(rendered).find(({ checked }) => checked)?.value;
const radioOf = (rendered: Shown, value: string) => {
  const found = radiosOf(rendered).find((radio) => radio.value === value);
  if (found === undefined) throw new Error(`No radio stands for ${value}.`);
  return found;
};
const settled = () => new Promise((resolve) => setTimeout(resolve));

const heard: unknown[] = [];
const onChange = (value: unknown) => void heard.push(value);

const valueEntries: readonly Entry[] = [
  {
    ...holds,
    id: "SegmentedControl.value.start",
    says: "the first segment that is not disabled is chosen at the start, or the one of defaultValue",
    about: "prop defaultValue",
    fixture: segments({ data: [{ value: "Day", label: "Day", disabled: true }, "Week", "Month"] }),
    assert: (rendered) => {
      expect(chosenIn(rendered), "none given").toBe("Week");
      const { unmount } = rendered.beside(
        fixture("SegmentedControl", { "aria-label": "Beside", data: days, defaultValue: "Month" }),
      );
      const beside = document.querySelector<HTMLInputElement>(
        '[aria-label="Beside"] input:checked',
      );
      expect(beside?.value, "given").toBe("Month");
      unmount();
    },
  },
  {
    ...holds,
    id: "SegmentedControl.value.follows",
    says: "the chosen segment follows value, and none is chosen when no segment stands for it",
    about: "prop value",
    fixture: segments({ value: "Week" }),
    assert: (rendered) => {
      expect(chosenIn(rendered)).toBe("Week");
      rendered.update({ value: "Month" });
      expect(chosenIn(rendered)).toBe("Month");
      rendered.update({ value: "Year" });
      expect(chosenIn(rendered)).toBeUndefined();
      expect(computed(rendered.at(part("indicator")), "visibility"), "no mark").toBe("hidden");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.value.asked",
    says: "a press calls onChange with the value as data has it, and not for the segment there is",
    about: "prop onChange",
    fixture: segments({ data: [1, 2, { value: true, label: "On" }], onChange }),
    assert: (rendered) => {
      heard.length = 0;
      radioOf(rendered, "1").click();
      radioOf(rendered, "2").click();
      radioOf(rendered, "true").click();
      expect(heard).toEqual([2, true]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.value.refused",
    says: "a value the app does not take is undone after the event",
    about: "prop value",
    fixture: segments({ value: "Day" }),
    assert: async (rendered) => {
      radioOf(rendered, "Month").click();
      await settled();
      expect(chosenIn(rendered)).toBe("Day");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.value.form",
    says: "the radios carry name, and share one made by the library when none is given",
    about: "prop name",
    fixture: segments(),
    assert: (rendered) => {
      const names = () => new Set(radiosOf(rendered).map(({ name }) => name));
      const [made] = names();
      expect(names().size, "one name").toBe(1);
      expect(made, "made").not.toBe("");
      rendered.update({ name: "view" });
      expect([...names()], "given").toEqual(["view"]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.data.segments",
    says: "data gives the segments, a value alone as its own label, and nothing renders for none",
    about: "prop data",
    fixture: segments({ data: ["Day", { value: "w", label: "Week" }] }),
    assert: (rendered) => {
      const labels = () => rendered.all(part("label")).map((label) => label.textContent);
      expect(labels()).toEqual(["Day", "Week"]);
      expect(radiosOf(rendered).map((radio) => radio.labels?.[0]?.textContent)).toEqual([
        "Day",
        "Week",
      ]);
      rendered.update({ data: ["Month"] });
      expect(labels()).toEqual(["Month"]);
      const { unmount } = rendered.beside(
        fixture("SegmentedControl", { "aria-label": "Beside", data: [] }),
      );
      expect(document.querySelector('[aria-label="Beside"]'), "none").toBeNull();
      unmount();
    },
  },
];

const has = (element: Element | undefined, name: string) => element?.hasAttribute(name);

const stateEntries: readonly Entry[] = [
  {
    ...holds,
    id: "SegmentedControl.state.disabled",
    says: "disabled disables each radio, dims the whole once and says so of the group",
    about: "prop disabled",
    fixture: segments({ disabled: true, onChange }),
    assert: (rendered) => {
      heard.length = 0;
      const { root, update, all } = rendered;
      expect(radiosOf(rendered).every(({ disabled }) => disabled)).toBe(true);
      expect(has(root, "data-disabled")).toBe(true);
      expect(root.getAttribute("aria-disabled")).toBe("true");
      expect([
        computed(root, "opacity"),
        computed(all(part("label"))[0] as Element, "opacity"),
      ]).toEqual(["0.5", "1"]);
      radioOf(rendered, "Week").click();
      expect(heard).toEqual([]);
      update({ disabled: false });
      expect(root.getAttribute("aria-disabled")).toBeNull();
      expect(computed(root, "opacity")).toBe("1");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.state.one-disabled",
    says: "an item with disabled dims and disables its own segment alone",
    about: "prop data",
    fixture: segments({ data: weekOff }),
    assert: (rendered) => {
      expect(radiosOf(rendered).map(({ disabled }) => disabled)).toEqual([false, true, false]);
      const week = rendered.all(part("label"))[1];
      expect(has(week, "data-disabled")).toBe(true);
      expect([computed(rendered.root, "opacity"), computed(week as Element, "opacity")]).toEqual([
        "1",
        "0.5",
      ]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.state.read-only",
    says: "readOnly keeps the value through a press, calls nothing and says so of the group",
    about: "prop readOnly",
    fixture: segments({ readOnly: true, onChange }),
    assert: async (rendered) => {
      heard.length = 0;
      radioOf(rendered, "Week").click();
      await settled();
      expect([chosenIn(rendered), heard]).toEqual(["Day", []]);
      expect(rendered.root.getAttribute("aria-readonly")).toBe("true");
      expect(rendered.all(part("label")).every((label) => has(label, "data-read-only"))).toBe(true);
      const cursor = () => computed(rendered.all(part("label"))[1] as Element, "cursor");
      expect(cursor()).toBe("default");
      rendered.update({ disabled: true });
      expect(cursor(), "disabled too").toBe("not-allowed");
      rendered.update({ disabled: false });
      rendered.update({ readOnly: false });
      radioOf(rendered, "Week").click();
      expect(heard).toEqual(["Week"]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.state.active",
    says: "the control and the label of the chosen segment are marked, and the label of a disabled one is not",
    about: "part control",
    fixture: segments({ value: "Week" }),
    assert: ({ all, update }) => {
      const marks = () =>
        ["control", "label"].map((name) => all(part(name)).map((each) => has(each, "data-active")));
      expect(marks()).toEqual(Array(2).fill([false, true, false]));
      update({ data: weekOff });
      expect(marks()).toEqual([
        [false, true, false],
        [false, false, false],
      ]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.state.accessible",
    says: "axe finds nothing at rest, with autoContrast on a colour, read only or disabled",
    about: "every part",
    fixture: segments(),
    media: { reducedMotion: true },
    assert: async ({ update, axe }) => {
      expect(await axe(), "at rest").toEqual([]);
      update({ color: "orange", autoContrast: true });
      expect(await axe(), "colour").toEqual([]);
      update({ color: undefined, autoContrast: undefined, readOnly: true });
      expect(await axe(), "read only").toEqual([]);
      update({ readOnly: false, disabled: true });
      expect(await axe(), "disabled").toEqual([]);
    },
  },
];

const boxOf = (element: Element) => element.getBoundingClientRect();
const separatorsOf = ({ all }: Shown) =>
  all(part("control")).map((control) => getComputedStyle(control, "::before").opacity);

const ofTheMark = ({ at }: Pick<Rendered, "at">, property: string) =>
  computed(at(part("indicator")), property);

const layoutEntries: readonly Entry[] = [
  {
    ...holds,
    id: "SegmentedControl.layout.mark",
    says: "the mark lies over the chosen segment",
    about: "part indicator",
    fixture: segments({ value: "Week", transitionDuration: 0 }),
    assert: ({ all, at, root }) => {
      const [mark, week] = [boxOf(at(part("indicator"))), boxOf(all(part("label"))[1] as Element)];
      expect(mark.left).toBeCloseTo(week.left, 0);
      expect(mark.width).toBeCloseTo(week.width, 0);
      expect(root.hasAttribute("data-initialized")).toBe(true);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.layout.transition-duration",
    says: "transitionDuration is the time of the slide in milliseconds, 250 unless given",
    about: "prop transitionDuration",
    fixture: segments({ value: "Week", transitionDuration: 0 }),
    assert: (rendered) => {
      expect(ofTheMark(rendered, "transition-duration")).toBe("0s");
      rendered.update({ transitionDuration: 500 });
      expect(ofTheMark(rendered, "transition-duration")).toBe("0.5s");
      rendered.update({ transitionDuration: undefined });
      expect(ofTheMark(rendered, "transition-duration")).toBe("0.25s");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.layout.transition-timing-function",
    says: "transitionTimingFunction is the easing of the slide, which starts fast and ends slowly unless given",
    about: "prop transitionTimingFunction",
    fixture: segments({ value: "Week", transitionTimingFunction: "linear" }),
    assert: (rendered) => {
      expect(ofTheMark(rendered, "transition-timing-function")).toBe("linear");
      rendered.update({ transitionTimingFunction: undefined });
      expect(ofTheMark(rendered, "transition-timing-function")).toBe(
        "cubic-bezier(0.32, 0.72, 0, 1)",
      );
    },
  },
  {
    ...holds,
    id: "SegmentedControl.layout.orientation",
    says: "vertical puts the segments one below the other, each as wide as the widest",
    about: "prop orientation",
    fixture: segments({ orientation: "vertical" }),
    assert: ({ all, root }) => {
      const [day, , month] = all(part("control")).map(boxOf);
      expect(day?.left).toBe(month?.left);
      expect(day?.width).toBe(month?.width);
      expect(day?.bottom).toBeLessThan(month?.top ?? 0);
      expect(root.dataset.orientation).toBe("vertical");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.layout.full-width",
    says: "fullWidth fills what is around it, in both orientations",
    about: "prop fullWidth",
    fixture: segments(),
    assert: ({ root, container, update }) => {
      const fills = () => Math.abs(boxOf(root).width - boxOf(container).width) < 1;
      expect(fills(), "off").toBe(false);
      update({ fullWidth: true });
      expect(fills(), "on").toBe(true);
      update({ orientation: "vertical" });
      expect(fills(), "vertical").toBe(true);
      update({ fullWidth: false });
      expect(fills(), "vertical and off").toBe(false);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.layout.borders",
    says: "a line stands between two segments of which neither is chosen, unless withItemsBorders is false",
    about: "prop withItemsBorders",
    fixture: segments({ value: "Day" }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      expect(separatorsOf(rendered)).toEqual(["0", "0", "1"]);
      rendered.update({ value: "Month" });
      expect(separatorsOf(rendered)).toEqual(["0", "1", "0"]);
      rendered.update({ withItemsBorders: false });
      expect(separatorsOf(rendered)).toEqual(["0", "0", "0"]);
    },
  },
];

const markOf = ({ at }: Pick<Rendered, "at">) =>
  computed(at(part("indicator")), "background-color");
const styled = (style: Record<string, string>) => segments({ style });

const lookEntries: readonly Entry[] = [
  {
    ...holds,
    id: "SegmentedControl.look.color",
    says: "color is the colour of the mark, which then has no shadow",
    about: "prop color",
    fixture: segments({ color: "salmon" }),
    assert: (rendered) => {
      expect(markOf(rendered)).toBe(painted(rendered.container, testColours.salmon));
      const shadow = () => computed(rendered.at(part("indicator")), "box-shadow");
      expect(shadow()).toBe("none");
      rendered.update({ color: undefined });
      expect(shadow()).not.toBe("none");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.look.auto-contrast",
    says: "autoContrast gives the chosen label black on a light colour, and white when it is off",
    about: "prop autoContrast",
    fixture: segments({ color: testColours.salmon, autoContrast: false }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      const text = () => computed(rendered.at(part("label")), "color");
      const off = text();
      rendered.update({ autoContrast: true });
      expect(text()).not.toBe(off);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.look.sizes",
    says: "size sets the height of a segment and of its text, sm unless given",
    about: "prop size",
    fixture: segments(),
    assert: ({ at, update }) => {
      const look = () => [
        `${boxOf(at(part("label"))).height}px`,
        computed(at(part("label")), "font-size"),
      ];
      expect(look(), "no size").toEqual(["32px", "14px"]);
      const sizes = {
        xs: ["24px", "12px"],
        sm: ["32px", "14px"],
        md: ["40px", "16px"],
        lg: ["44px", "18px"],
        xl: ["48px", "20px"],
      };
      for (const [size, length] of Object.entries(sizes)) {
        update({ size });
        expect(look(), size).toEqual(length);
      }
    },
  },
  {
    ...holds,
    id: "SegmentedControl.look.radius",
    says: "radius rounds the whole, and each segment by 4px less, or a quarter when that is more",
    about: "prop radius",
    fixture: segments({ radius: 16 }),
    assert: ({ root, at, update }) => {
      const corners = () =>
        [root, at(part("label")), at(part("indicator"))].map((each) =>
          computed(each, "border-top-left-radius"),
        );
      expect(corners()).toEqual(["16px", "12px", "12px"]);
      update({ radius: 4 });
      expect(corners()).toEqual(["4px", "1px", "1px"]);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.radius",
    says: "--sc-radius on the root rounds it",
    about: "variable --sc-radius",
    fixture: styled({ "--sc-radius": "10px" }),
    assert: ({ root }) => {
      expect(computed(root, "border-top-left-radius")).toBe("10px");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.color",
    says: "--sc-color on the root is the colour of the mark",
    about: "variable --sc-color",
    fixture: styled({ "--sc-color": testColours.salmon }),
    assert: (rendered) => {
      expect(markOf(rendered)).toBe(testColours.salmon);
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.font-size",
    says: "--sc-font-size on the root is that of a label",
    about: "variable --sc-font-size",
    fixture: styled({ "--sc-font-size": "15px" }),
    assert: ({ at }) => {
      expect(computed(at(part("label")), "font-size")).toBe("15px");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.padding",
    says: "--sc-padding on the root is that of a label",
    about: "variable --sc-padding",
    fixture: styled({ "--sc-padding": "3px 9px" }),
    assert: ({ at }) => {
      expect(computed(at(part("label")), "padding")).toBe("3px 9px");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.shadow",
    says: "--sc-shadow on the root is the shadow of the mark",
    about: "variable --sc-shadow",
    fixture: styled({ "--sc-shadow": "none" }),
    assert: ({ at }) => {
      expect(computed(at(part("indicator")), "box-shadow")).toBe("none");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.transition-duration",
    says: "--sc-transition-duration on the root is that of the slide",
    about: "variable --sc-transition-duration",
    fixture: styled({ "--sc-transition-duration": "0.4s" }),
    assert: (rendered) => {
      expect(ofTheMark(rendered, "transition-duration")).toBe("0.4s");
    },
  },
  {
    ...holds,
    id: "SegmentedControl.variables.transition-timing-function",
    says: "--sc-transition-timing-function on the root is that of the slide",
    about: "variable --sc-transition-timing-function",
    fixture: styled({ "--sc-transition-timing-function": "linear" }),
    assert: (rendered) => {
      expect(ofTheMark(rendered, "transition-timing-function")).toBe("linear");
    },
  },
];

export const segmentedControlSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SegmentedControl",
      reference,
      fixture: withEveryPart,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("SegmentedControl", withEveryPart),
    ...valueEntries,
    ...stateEntries,
    ...layoutEntries,
    ...lookEntries,
  ],
};
