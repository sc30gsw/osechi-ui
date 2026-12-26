import { expect } from "vite-plus/test";
import { circleOf, customIcon, dotIn, inputOf } from "#/spec/radio-readings.ts";
import { inlineIconEntries } from "#/spec/inline-icon-members.ts";
import { inTheNextTask, radiusRounds, sizes } from "#/spec/inline-control-readings.ts";
import { inlineControlEntries, inlineVariantEntries } from "#/spec/inline-control-members.ts";
import { errorStylesEntry, inlineFieldEntries } from "#/spec/inline-field-members.ts";
import { cardEntries } from "#/spec/radio-card-members.ts";
import { groupEntries } from "#/spec/radio-group-members.ts";
import { indicatorEntries } from "#/spec/radio-indicator-members.ts";
import { computed, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { memberSuite } from "#/spec/system-props.ts";

const parts = [
  "root",
  "body",
  "inner",
  "radio",
  "icon",
  "labelWrapper",
  "label",
  "description",
  "error",
] as const;

const reference = {
  props: [
    "autoContrast",
    "checked",
    "color",
    "defaultChecked",
    "description",
    "disabled",
    "error",
    "icon",
    "iconColor",
    "id",
    "label",
    "labelPosition",
    "onChange",
    "radius",
    "readOnly",
    "size",
    "value",
    "variant",
    "withErrorStyles",
    "wrapperProps",
  ],
  parts: ["radio"],
  variables: ["--radio-size", "--radio-radius", "--radio-icon-color"],
  exports: ["RadioIcon"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { olive } = testColours;

const radio = (props: Props = {}) => unbuilt("Radio", { "aria-label": "Tokyo", ...props });

const chosen = (props: Props = {}) => radio({ checked: true, ...props });

const suite = memberSuite({
  component: "Radio",
  id: (area) => `Radio.${area}`,
  control: "input",
  reference: {
    props: [],
    parts,
    variables: ["--radio-size"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) =>
    unbuilt("Radio", { label: "Tokyo", description: "Helps", error: "Wrong", ...props }),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Radio.variant.data");

const seen: string[] = [];

const hears = {
  onClick: () => seen.push("click"),
  onChange: (event: Event) =>
    seen.push(`change ${String((event.currentTarget as HTMLInputElement).checked)}`),
};

const stateEntries: readonly Entry[] = [
  {
    id: "Radio.checked.held",
    says: "checked chooses the radio and writes data-checked on the root, and checked={false} neither",
    about: "prop checked",
    status: "holds",
    fixture: chosen(),
    assert: ({ root, update }) => {
      const state = () => [inputOf(root).checked, root.hasAttribute("data-checked")];
      expect(state(), "true").toEqual([true, true]);
      update({ checked: false });
      expect(state(), "false").toEqual([false, false]);
    },
  },
  {
    id: "Radio.checked.refused",
    says: "a press the app does not take calls onChange once with the new state in its event, and the radio is as it was",
    about: "prop checked",
    status: "holds",
    fixture: radio({ checked: false, onChange: hears.onChange }),
    assert: async ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      expect(seen, "onChange").toEqual(["change true"]);
      await inTheNextTask();
      expect(inputOf(root).checked, "the radio").toBe(false);
      expect(root.hasAttribute("data-checked"), "data-checked").toBe(false);
    },
  },
  {
    id: "Radio.checked.default",
    says: "defaultChecked chooses the radio at the start, and the root has no data-checked",
    about: "prop defaultChecked",
    status: "holds",
    fixture: radio({ defaultChecked: true }),
    assert: ({ root }) => {
      expect([inputOf(root).checked, root.hasAttribute("data-checked")]).toEqual([true, false]);
    },
  },
  {
    id: "Radio.events.change",
    says: "a press calls onClick, then onChange, and a press on the radio that is chosen already calls onClick alone",
    about: "prop onChange",
    status: "holds",
    fixture: radio(hears),
    assert: ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      inputOf(root).click();
      expect(seen).toEqual(["click", "change true", "click"]);
    },
  },
  {
    id: "Radio.read-only.held",
    says: "with readOnly and checked the radio follows the app alone: a press calls no onChange and changes nothing, and the input has the readonly attribute",
    about: "prop readOnly",
    status: "holds",
    fixture: radio({ readOnly: true, checked: false, onChange: hears.onChange }),
    assert: async ({ root, update }) => {
      seen.length = 0;
      expect(inputOf(root).hasAttribute("readonly"), "readonly").toBe(true);
      for (const checked of [false, true]) {
        update({ checked });
        inputOf(root).click();
        await inTheNextTask();
        expect(inputOf(root).checked, `checked={${String(checked)}}`).toBe(checked);
      }
      expect(seen, "onChange").toEqual([]);
    },
  },
  {
    id: "Radio.read-only.own",
    says: "with readOnly and defaultChecked a press calls onClick alone and the radio stays chosen",
    about: "prop readOnly",
    status: "holds",
    fixture: radio({ readOnly: true, defaultChecked: true, ...hears }),
    assert: ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      expect(seen, "calls").toEqual(["click"]);
      expect(inputOf(root).checked, "the radio").toBe(true);
    },
  },
  {
    id: "Radio.native.attributes",
    says: "the input is the browser's own radio and takes value, name, required and tabindex",
    about: "part radio",
    status: "holds",
    fixture: radio({ value: "tyo", name: "city", required: true, tabindex: -1 }),
    assert: ({ root }) => {
      const { type, value, name, required, tabIndex } = inputOf(root);
      expect({ type, value, name, required, tabIndex }).toEqual({
        type: "radio",
        value: "tyo",
        name: "city",
        required: true,
        tabIndex: -1,
      });
    },
  },
];

const iconEntries: readonly Entry[] = [
  {
    id: "Radio.icon.default",
    says: "the radio shows a dot in its middle when it is chosen, and no icon otherwise",
    about: "prop icon",
    status: "holds",
    fixture: radio(),
    assert: ({ root, update }) => {
      expect(dotIn(root), "not chosen").toBe("nothing");
      update({ checked: true });
      expect(dotIn(root), "chosen").toBe("dot");
      const [circle, dot] = [circleOf(root), root.querySelector("circle") as Element].map(
        (element) => element.getBoundingClientRect(),
      );
      expect(dot.x + dot.width / 2, "its middle").toBeCloseTo(circle.x + circle.width / 2, 1);
      expect(dot.y + dot.height / 2, "its middle").toBeCloseTo(circle.y + circle.height / 2, 1);
    },
  },
  {
    id: "Radio.icon.given",
    says: "icon is a component that is given a width and a height that fill the room of the dot, and what it returns shows in its place",
    about: "prop icon",
    status: "holds",
    fixture: chosen({ icon: customIcon }),
    assert: ({ root, at }) => {
      const room = at({ part: "icon" });
      const [drawn, around] = [room.querySelector("[data-custom]") as Element, room].map(
        (element) => element.getBoundingClientRect(),
      );
      expect([drawn.width, drawn.height], "its room").toEqual([around.width, around.height]);
      expect(root.querySelectorAll("svg").length, "one icon").toBe(1);
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    id: "Radio.size.scale",
    says: "each size from xs to xl makes the radio a square of 14, 16, 20, 24 or 30 pixels through --radio-size, sm unless given, and the label's text and its line grow with it",
    about: "prop size",
    status: "holds",
    fixture: radio({ label: "Tokyo" }),
    assert: ({ root, at, update }) => {
      const sides = () => [computed(circleOf(root), "width"), computed(circleOf(root), "height")];
      expect(sides(), "no size").toEqual([sizes.sm, sizes.sm]);
      const texts = Object.entries(sizes).map(([size, side]) => {
        update({ size });
        expect(sides(), size).toEqual([side, side]);
        const label = at({ part: "label" });
        return ["font-size", "line-height"].map((name) => Number.parseFloat(computed(label, name)));
      });
      for (const [index, [fontSize, line]] of texts.entries()) {
        expect(line, "the line is as high as the radio").toBeGreaterThanOrEqual(
          Number.parseFloat(Object.values(sizes)[index]),
        );
        expect(fontSize, "the text").toBeGreaterThan(texts[index - 1]?.[0] ?? 0);
      }
    },
  },
  {
    id: "Radio.size.length",
    says: "a size of 40 or 2.5rem makes the radio a square of 40 pixels",
    about: "variable --radio-size",
    status: "holds",
    fixture: radio({ size: 40 }),
    assert: ({ root, update }) => {
      expect(computed(circleOf(root), "width"), "a number").toBe("40px");
      update({ size: "2.5rem" });
      expect(computed(circleOf(root), "height"), "a length").toBe("40px");
      expect(root.hasAttribute("data-size"), "data-size").toBe(false);
    },
    decision: "Q432",
  },
  {
    id: "Radio.radius.scale",
    says: "radius rounds the radio by a step of the scale or by a length",
    about: "prop radius",
    status: "holds",
    fixture: radio(),
    assert: ({ root, update }) => {
      const corner = () => computed(circleOf(root), "border-top-left-radius");
      radiusRounds(circleOf(root), update);
      update({ radius: undefined, vars: () => ({ root: { "--radio-radius": "9px" } }) });
      expect(corner(), "--radio-radius").toBe("9px");
    },
  },
  {
    id: "Radio.radius.default",
    says: "with no radius the radio is a full circle, whatever the theme's defaultRadius is",
    about: "variable --radio-radius",
    status: "holds",
    fixture: { ...radio(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(circleOf(root), "border-top-left-radius");
      expect(corner(), "none").toBe(sizes.sm);
      update({ size: "lg" });
      expect(corner(), "a larger one").toBe(sizes.lg);
      update({ radius: "xs" });
      expect(corner(), "its own").toBe(radiusLengths.xs);
    },
  },
  {
    id: "Radio.variant.colors",
    says: "a chosen radio is painted in the color with filled, has a line and an icon of it with outline, and a light ground of it with no line with light",
    about: "variable --radio-icon-color",
    status: "holds",
    fixture: chosen({ color: olive }),
    assert: ({ root, at, update }) => {
      const colours = () => ({
        ground: settled(circleOf(root), "background-color"),
        line: settled(circleOf(root), "border-top-color"),
        icon: settled(at({ part: "icon" }), "color"),
      });
      const none = "rgba(0, 0, 0, 0)";
      expect(colours(), "filled").toMatchObject({ ground: olive, line: olive });
      update({ variant: "outline" });
      expect(colours(), "outline").toEqual({ ground: none, line: olive, icon: olive });
      update({ variant: "light" });
      const light = colours();
      expect(light.line, "the line of light").toBe(none);
      expect([olive, none], "the ground of light").not.toContain(light.ground);
      update({ checked: false });
      const plain = colours();
      update({ variant: "filled" });
      expect(colours().ground, "every variant looks the same when it is not chosen").toBe(
        plain.ground,
      );
    },
  },
];

function inAForm(root: HTMLElement, check: (form: HTMLFormElement) => void): void {
  const place = document.createComment("");
  root.replaceWith(place);
  const form = document.createElement("form");
  form.append(root);
  place.after(form);
  check(form);
  form.replaceWith(root);
  place.remove();
}

const inGroup = (group: Props, radio: Props) =>
  unbuilt("RadioGroup", { label: "Cities", ...group }, [
    unbuilt("Radio", { label: "Tokyo", value: "tyo", ...radio }),
  ]);

const surroundingEntries: readonly Entry[] = [
  {
    id: "Radio.form.submitted",
    says: "a form sends the input's value under its name while it is chosen",
    about: "prop value",
    status: "holds",
    fixture: chosen({ name: "city", value: "tyo" }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        const sent = () => [...new FormData(form)];
        expect(sent(), "chosen").toEqual([["city", "tyo"]]);
        update({ checked: false });
        expect(sent(), "not chosen").toEqual([]);
      });
    },
  },
  {
    id: "Radio.form.reset",
    says: "a reset of the form brings defaultChecked back, and leaves a radio whose app holds checked as the app has it",
    about: "prop defaultChecked",
    status: "holds",
    fixture: radio({ defaultChecked: false }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        inputOf(root).click();
        form.reset();
        expect(inputOf(root).checked, "defaultChecked").toBe(false);
        update({ checked: true });
        form.reset();
        expect(inputOf(root).checked, "the app's").toBe(true);
      });
    },
  },
  {
    id: "Radio.group.item",
    says: "in a Radio.Group a radio is chosen, with data-checked, when the group's value is its value, whatever its own checked is",
    about: "prop value",
    status: "holds",
    fixture: inGroup({ value: "tyo" }, { checked: false }),
    assert: ({ at, update }) => {
      const root = () => at({ of: "Radio", part: "root" });
      const state = () => [inputOf(root()).checked, root().hasAttribute("data-checked")];
      expect(state(), "the value").toEqual([true, true]);
      update({ value: "osa" });
      expect(state(), "another value").toEqual([false, false]);
    },
  },
  {
    id: "Radio.group.item-size",
    says: "in a Radio.Group a radio takes its own size, or else the group's",
    about: "prop size",
    status: "holds",
    fixture: inGroup({ size: "lg" }, {}),
    assert: ({ at, update }) => {
      const root = () => at({ of: "Radio", part: "root" });
      const marks = () => [
        root().getAttribute("data-size"),
        computed(circleOf(root()), "width"),
        computed(at({ of: "Radio", part: "label" }), "font-size"),
      ];
      expect(marks(), "the group's").toEqual(["lg", sizes.lg, "18px"]);
      update({ size: "xs" }, 1);
      expect(marks(), "its own").toEqual(["xs", sizes.xs, "12px"]);
    },
  },
  {
    id: "Radio.accessibility.axe",
    says: "a Radio has no accessibility violation with a label, a description, an error, disabled or chosen, nor when aria-label names it",
    about: "every part",
    status: "holds",
    fixture: unbuilt("Radio", { label: "Tokyo" }),
    assert: async ({ axe, update }) => {
      const states: readonly Props[] = [
        {},
        { description: "Helps", error: "Wrong" },
        { checked: true },
        { disabled: true },
        { disabled: false, label: undefined, "aria-label": "Tokyo" },
      ];
      for (const state of states) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  },
];

const memberEntries: readonly Entry[] = [...groupEntries, ...cardEntries, ...indicatorEntries];

export const radioSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...inlineFieldEntries({ component: "Radio", control: radio, inputOf }),
    errorStylesEntry({ component: "Radio", control: radio, inputOf }),
    ...inlineVariantEntries({ component: "Radio", control: radio, inputOf }),
    ...inlineControlEntries({
      component: "Radio",
      control: radio,
      inputOf,
      markedControl: "a chosen radio",
    }),
    ...stateEntries,
    ...iconEntries,
    ...lookEntries,
    ...surroundingEntries,
    ...memberEntries,
    ...inlineIconEntries({
      component: "Radio",
      prefix: "Radio.radio-icon",
      icon: "RadioIcon",
      shape: "circle",
      drawing: "r",
      paint: "fill",
      drawnIn: "a chosen Radio",
    }),
  ],
};
