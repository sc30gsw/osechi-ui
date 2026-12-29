import { expect } from "vite-plus/test";
import { computed, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { inlineControlEntries } from "#/spec/inline-control-members.ts";
import { inTheNextTask, press, radiusRounds } from "#/spec/inline-control-readings.ts";
import { inAForm } from "#/spec/inline-toggle-members.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { memberSuite } from "#/spec/system-props.ts";

const reference = {
  props: [
    "autoContrast",
    "checked",
    "children",
    "color",
    "defaultChecked",
    "defaultValue",
    "disabled",
    "icon",
    "id",
    "multiple",
    "name",
    "onChange",
    "radius",
    "readOnly",
    "size",
    "type",
    "value",
    "variant",
    "wrapperProps",
  ],
  parts: ["input", "label", "iconWrapper", "checkIcon"],
  variables: ["--chip-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { olive } = testColours;

const chip = (props: Props = {}) => unbuilt("Chip", props, "Tea");
const isOn = (props: Props = {}) => chip({ checked: true, ...props });

function inputOf(root: Element): HTMLInputElement {
  const input = root.querySelector("input");
  if (input === null) throw new Error("The root holds no input.");
  return input;
}

const labelOf = (root: Element) => root.querySelector("label") as HTMLElement;

const seen: unknown[] = [];
const hears = { onChange: (value: unknown) => seen.push(value) };

const suite = memberSuite({
  component: "Chip",
  id: (area) => `Chip.${area}`,
  control: "input",
  reference: {
    props: [],
    parts: ["root", ...reference.parts],
    variables: ["--chip-radius"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) => isOn(props),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Chip.variant.data");

const stateEntries: readonly Entry[] = [
  {
    id: "Chip.checked.held",
    says: "checked marks the input and writes data-checked on the label, and checked={false} neither",
    about: "prop checked",
    status: "holds",
    fixture: isOn(),
    assert: async ({ root, update }) => {
      const state = () => [inputOf(root).checked, labelOf(root).hasAttribute("data-checked")];
      expect(state(), "true").toEqual([true, true]);
      update({ checked: false });
      await inTheNextTask();
      expect(state(), "false").toEqual([false, false]);
    },
  },
  {
    id: "Chip.checked.refused",
    says: "a press the app does not take calls onChange once with the new state, and the chip is as it was",
    about: "prop onChange",
    status: "holds",
    fixture: chip({ checked: false, ...hears }),
    assert: async ({ root }) => {
      seen.length = 0;
      await press(inputOf(root));
      expect(seen, "onChange").toEqual([true]);
      expect(inputOf(root).checked, "the input").toBe(false);
      expect(labelOf(root).hasAttribute("data-checked"), "data-checked").toBe(false);
    },
  },
  {
    id: "Chip.checked.default",
    says: "defaultChecked turns the chip on at the start, a press on its label turns it off with false given to onChange, and a reset of the form brings it back",
    about: "prop defaultChecked",
    status: "holds",
    fixture: chip({ defaultChecked: true, ...hears }),
    assert: async ({ root }) => {
      seen.length = 0;
      const state = () => [inputOf(root).checked, labelOf(root).hasAttribute("data-checked")];
      expect(state(), "at the start").toEqual([true, true]);
      await press(labelOf(root));
      expect(state(), "pressed").toEqual([false, false]);
      expect(seen, "onChange").toEqual([false]);
      inAForm(root, (form) => {
        form.reset();
        expect(inputOf(root).checked, "reset").toBe(true);
      });
    },
  },
  {
    id: "Chip.read-only.held",
    says: "with readOnly a press changes nothing and calls no onChange, and the input has the readonly attribute",
    about: "prop readOnly",
    status: "holds",
    fixture: chip({ readOnly: true, defaultChecked: true, ...hears }),
    assert: async ({ root }) => {
      seen.length = 0;
      expect(inputOf(root).hasAttribute("readonly"), "readonly").toBe(true);
      await press(inputOf(root));
      expect([inputOf(root).checked, seen]).toEqual([true, []]);
    },
  },
  {
    id: "Chip.native.type",
    says: "the input is the browser's own checkbox, or its radio with type radio",
    about: "prop type",
    status: "holds",
    fixture: chip(),
    assert: ({ root, update }) => {
      expect(inputOf(root).type, "unset").toBe("checkbox");
      update({ type: "radio" });
      expect(inputOf(root).type, "radio").toBe("radio");
    },
  },
  {
    id: "Chip.native.form",
    says: "a form sends the text of value under name while the chip is on",
    about: "prop value",
    status: "holds",
    fixture: isOn({ name: "drink", value: 5 }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        const sent = () => [...new FormData(form)];
        expect(sent(), "on").toEqual([["drink", "5"]]);
        update({ value: undefined });
        expect(sent(), "with no value").toEqual([["drink", "on"]]);
        update({ checked: false });
        expect(sent(), "off").toEqual([]);
      });
    },
  },
  {
    id: "Chip.label.names",
    says: "the children are the label of the input, whose id is the one given or one the library makes",
    about: "prop id",
    status: "holds",
    fixture: chip(),
    assert: ({ root, update }) => {
      const input = inputOf(root);
      expect(input.labels?.[0]?.textContent, "made").toBe("Tea");
      update({ id: "tea" });
      expect([input.id, input.labels?.[0]?.textContent], "given").toEqual(["tea", "Tea"]);
    },
  },
];

const iconEntries: readonly Entry[] = [
  {
    id: "Chip.icon.default",
    says: "a tick stands before the text while the chip is on, and the chip is as wide as when it is off",
    about: "part checkIcon",
    status: "holds",
    fixture: chip({ checked: false }),
    assert: async ({ root, all, update }) => {
      const width = () => labelOf(root).getBoundingClientRect().width;
      expect(all({ part: "checkIcon" }).length, "off").toBe(0);
      const off = width();
      update({ checked: true });
      await inTheNextTask();
      expect(all({ part: "checkIcon" }).length, "on").toBe(1);
      expect(Math.abs(width() - off), "the change of its width").toBeLessThan(2);
    },
  },
  {
    id: "Chip.icon.given",
    says: "icon takes the place of the tick, and null or false shows none and keeps the padding",
    about: "prop icon",
    status: "holds",
    fixture: isOn({ icon: "x" }),
    assert: ({ at, all, update }) => {
      expect(at({ part: "iconWrapper" }).textContent, "given").toBe("x");
      expect(all({ part: "checkIcon" }).length, "the tick").toBe(0);
      for (const icon of [null, false]) {
        update({ icon });
        expect(all({ part: "iconWrapper" }).length, String(icon)).toBe(0);
        expect(computed(at({ part: "label" }), "padding-left"), String(icon)).toBe("20px");
      }
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    id: "Chip.variant.data",
    says: "variant writes data-variant on the root, filled unless given, and one that is not listed is drawn and written as filled",
    about: "prop variant",
    status: "holds",
    fixture: isOn(),
    assert: ({ root, update }) => {
      const marks = () => [root.dataset["variant"], settled(labelOf(root), "background-color")];
      const filled = marks();
      expect(filled[0], "unset").toBe("filled");
      update({ variant: "unknown" });
      expect(marks(), "not listed").toEqual(filled);
    },
    decision: "Q432",
  },
  {
    id: "Chip.variant.colors",
    says: "a chip that is on is painted in the color with filled, has a line and a tick of it with outline, and a light ground of it with light",
    about: "part iconWrapper",
    status: "holds",
    fixture: isOn({ color: olive }),
    assert: ({ root, at, update }) => {
      const colours = () => ({
        ground: settled(labelOf(root), "background-color"),
        line: settled(labelOf(root), "border-top-color"),
        icon: settled(at({ part: "iconWrapper" }), "color"),
      });
      const none = "rgba(0, 0, 0, 0)";
      expect(colours(), "filled").toMatchObject({ ground: olive, line: none });
      update({ variant: "outline" });
      expect(colours(), "outline").toEqual({ ground: none, line: olive, icon: olive });
      update({ variant: "light" });
      expect([olive, none], "the ground of light").not.toContain(colours().ground);
    },
  },
  {
    id: "Chip.auto-contrast.given",
    says: "autoContrast is on unless false is given: the text on yellow has the colour with contrast, and with false the theme's white",
    about: "prop autoContrast",
    status: "holds",
    fixture: isOn({ color: "yellow" }),
    assert: ({ root, update }) => {
      const text = () => settled(labelOf(root), "color");
      const unset = text();
      update({ autoContrast: false });
      expect(text(), "false").not.toBe(unset);
      update({ autoContrast: true });
      expect(text(), "true").toBe(unset);
    },
    decision: "Q79",
  },
  {
    id: "Chip.radius.scale",
    says: "radius rounds the chip by a step of the scale or by a length",
    about: "prop radius",
    status: "holds",
    fixture: chip(),
    assert: ({ root, update }) => {
      radiusRounds(labelOf(root), update);
      update({ radius: undefined, vars: () => ({ root: { "--chip-radius": "9px" } }) });
      expect(computed(labelOf(root), "border-top-left-radius"), "--chip-radius").toBe("9px");
    },
  },
  {
    id: "Chip.radius.default",
    says: "with no radius the chip is fully round, whatever the theme's defaultRadius is",
    about: "variable --chip-radius",
    status: "holds",
    fixture: { ...chip(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(labelOf(root), "border-top-left-radius");
      expect(Number.parseFloat(corner()), "its own").toBeGreaterThan(40);
      update({ radius: "xs" });
      expect(corner(), "given").toBe(radiusLengths.xs);
    },
  },
];

const inGroup = (group: Props) =>
  unbuilt("ChipGroup", { "aria-label": "Drinks", ...group }, [
    unbuilt("Chip", { value: "tea", checked: false }, "Tea"),
    unbuilt("Chip", { value: 2 }, "Coffee"),
  ]);

const inputsIn = (group: Element) => [...group.querySelectorAll("input")];
const onIn = (group: Element) => inputsIn(group).map(({ checked }) => checked);

const groupEntries: readonly Entry[] = [
  {
    id: "Chip.group.one",
    says: "Chip.Group: its root has no box and role radiogroup, its chips are radios of one name, and onChange is called with the value of the one pressed, in the type it was given in",
    about: "prop defaultValue",
    status: "holds",
    fixture: inGroup({ defaultValue: "tea", ...hears }),
    assert: async ({ root }) => {
      seen.length = 0;
      const inputs = inputsIn(root);
      expect([root.getAttribute("role"), computed(root, "display")]).toEqual([
        "radiogroup",
        "contents",
      ]);
      expect(inputs.map(({ type }) => type)).toEqual(["radio", "radio"]);
      expect(inputs[0].name, "a name").not.toBe("");
      expect(inputs[1].name, "the same name").toBe(inputs[0].name);
      expect(onIn(root), "at the start").toEqual([true, false]);
      await press(inputs[1]);
      expect([onIn(root), seen], "pressed").toEqual([[false, true], [2]]);
    },
  },
  {
    id: "Chip.group.several",
    says: "Chip.Group: with multiple it has role group, its chips are checkboxes with no name, and onChange is called with every value, the one pressed added at the end or taken out",
    about: "prop multiple",
    status: "holds",
    fixture: inGroup({ multiple: true, defaultValue: [2], ...hears }),
    assert: async ({ root }) => {
      seen.length = 0;
      const inputs = inputsIn(root);
      expect(root.getAttribute("role")).toBe("group");
      expect(inputs.map(({ type, name }) => [type, name])).toEqual([
        ["checkbox", ""],
        ["checkbox", ""],
      ]);
      await press(inputs[0]);
      expect(onIn(root), "both").toEqual([true, true]);
      await press(inputs[1]);
      expect(onIn(root), "one").toEqual([true, false]);
      expect(seen).toEqual([[2, "tea"], ["tea"]]);
    },
  },
  {
    id: "Chip.group.refused",
    says: "Chip.Group: a value the app holds decides, whatever the checked of a chip is, a press the app does not take is undone, and null turns every chip off",
    about: "prop value",
    status: "holds",
    fixture: inGroup({ value: "tea", ...hears }),
    assert: async ({ root, update }) => {
      seen.length = 0;
      expect(onIn(root), "held").toEqual([true, false]);
      await press(inputsIn(root)[1]);
      expect([onIn(root), seen], "refused").toEqual([[true, false], [2]]);
      update({ value: null });
      await inTheNextTask();
      expect(onIn(root), "null").toEqual([false, false]);
    },
  },
  {
    id: "Chip.group.name",
    says: "Chip.Group: name names every radio of the group",
    about: "prop name",
    status: "holds",
    fixture: inGroup({ name: "drink" }),
    assert: ({ root }) => {
      expect(inputsIn(root).map(({ name }) => name)).toEqual(["drink", "drink"]);
    },
  },
  {
    id: "Chip.accessibility.axe",
    says: "a Chip has no accessibility violation off, on, in each variant or disabled",
    about: "prop children",
    status: "holds",
    fixture: chip(),
    assert: async ({ axe, update }) => {
      const states: readonly Props[] = [
        {},
        { checked: true },
        { variant: "outline" },
        { variant: "light" },
        { disabled: true },
      ];
      for (const state of states) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  },
];

export const chipSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...inlineControlEntries({
      component: "Chip",
      control: chip,
      inputOf,
      markedControl: "a chip that is on",
      paintedOf: labelOf,
    }),
    ...stateEntries,
    ...iconEntries,
    ...lookEntries,
    ...groupEntries,
  ],
};
