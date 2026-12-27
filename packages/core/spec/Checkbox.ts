import { expect } from "vite-plus/test";
import { boxOf, checkedIcon, dashOrTick, inputOf } from "#/spec/checkbox-readings.ts";
import { inlineIconEntries } from "#/spec/inline-icon-members.ts";
import { inTheNextTask, radiusRounds, sizes } from "#/spec/inline-control-readings.ts";
import { inlineControlEntries, inlineVariantEntries } from "#/spec/inline-control-members.ts";
import { inlineFieldEntries, thickBorderInError } from "#/spec/inline-field-members.ts";
import { cardEntries } from "#/spec/checkbox-card-members.ts";
import { groupEntries } from "#/spec/checkbox-group-members.ts";
import { indicatorEntries } from "#/spec/checkbox-indicator-members.ts";
import { computed, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
import { inAForm, toggleEntries } from "#/spec/inline-toggle-members.ts";
import { memberSuite } from "#/spec/system-props.ts";

const parts = [
  "root",
  "body",
  "inner",
  "input",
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
    "indeterminate",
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
  parts: ["input"],
  variables: ["--checkbox-size", "--checkbox-radius", "--checkbox-icon-color"],
  exports: ["CheckIcon"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const { olive } = testColours;

const checkbox = (props: Props = {}) => unbuilt("Checkbox", { "aria-label": "Agree", ...props });

const ticked = (props: Props = {}) => checkbox({ checked: true, ...props });

const suite = memberSuite({
  component: "Checkbox",
  id: (area) => `Checkbox.${area}`,
  control: "input",
  reference: {
    props: [],
    parts,
    variables: ["--checkbox-size"],
    exports: [],
    polymorphic: false,
  },
  fixture: (props) =>
    unbuilt("Checkbox", { label: "Agree", description: "Helps", error: "Wrong", ...props }),
  statuses: { ...layoutStatuses, "static classes": "holds" },
}).filter(({ id }) => id !== "Checkbox.variant.data");

const stateEntries: readonly Entry[] = [
  {
    id: "Checkbox.indeterminate.property",
    says: "indeterminate makes the input partly checked with data-indeterminate, and false neither",
    about: "prop indeterminate",
    status: "holds",
    fixture: checkbox({ indeterminate: true }),
    assert: ({ root, update }) => {
      const state = () => [
        inputOf(root).indeterminate,
        inputOf(root).hasAttribute("data-indeterminate"),
      ];
      expect(state(), "true").toEqual([true, true]);
      update({ indeterminate: false });
      expect(state(), "false").toEqual([false, false]);
    },
  },
  {
    id: "Checkbox.indeterminate.pressed",
    says: "a press on a partly checked box ticks it and the browser takes the partly checked state away, while the dash stays until the app drops indeterminate",
    about: "prop indeterminate",
    status: "holds",
    fixture: checkbox({ indeterminate: true }),
    assert: async ({ root }) => {
      inputOf(root).click();
      await inTheNextTask();
      expect([inputOf(root).checked, inputOf(root).indeterminate], "the input").toEqual([
        true,
        false,
      ]);
      expect(dashOrTick(root), "the icon").toBe("dash");
    },
  },
  {
    id: "Checkbox.native.attributes",
    says: "the input is the browser's own checkbox and takes value, name, required and tabindex",
    about: "part input",
    status: "holds",
    fixture: checkbox({ value: "yes", name: "agree", required: true, tabindex: -1 }),
    assert: ({ root }) => {
      const { type, value, name, required, tabIndex } = inputOf(root);
      expect({ type, value, name, required, tabIndex }).toEqual({
        type: "checkbox",
        value: "yes",
        name: "agree",
        required: true,
        tabIndex: -1,
      });
    },
  },
];

const iconEntries: readonly Entry[] = [
  {
    id: "Checkbox.icon.default",
    says: "the box shows a tick when it is ticked, a dash when it is partly checked, and no icon with neither",
    about: "prop icon",
    status: "holds",
    fixture: checkbox(),
    assert: ({ root, update }) => {
      expect(dashOrTick(root), "neither").toBe("nothing");
      update({ checked: true });
      expect(dashOrTick(root), "ticked").toBe("tick");
      update({ indeterminate: true });
      expect(dashOrTick(root), "ticked and partly checked").toBe("dash");
      update({ checked: false });
      expect(dashOrTick(root), "partly checked").toBe("dash");
    },
  },
  {
    id: "Checkbox.icon.given",
    says: "icon is a component that is given indeterminate and a width and a height that fill the icon's room, and what it returns shows in place of the tick",
    about: "prop icon",
    status: "holds",
    fixture: ticked({ icon: checkedIcon }),
    assert: ({ root, at, update }) => {
      const icon = () => at({ part: "icon" }).querySelector("[data-custom]");
      expect(icon()?.getAttribute("data-custom"), "ticked").toBe("tick");
      const room = at({ part: "icon" }).getBoundingClientRect();
      const drawn = icon()?.getBoundingClientRect();
      expect([drawn?.width, drawn?.height], "its room").toEqual([room.width, room.height]);
      expect(root.querySelectorAll("svg").length, "one icon").toBe(1);
      update({ indeterminate: true });
      expect(icon()?.getAttribute("data-custom"), "partly checked").toBe("dash");
    },
  },
];

const lookEntries: readonly Entry[] = [
  {
    id: "Checkbox.size.scale",
    says: "each size from xs to xl makes the box a square of 14, 16, 20, 24 or 30 pixels through --checkbox-size, sm unless given, and the label's text and its line grow with it",
    about: "prop size",
    status: "holds",
    fixture: checkbox({ label: "Agree" }),
    assert: ({ root, at, update }) => {
      const sides = () => [computed(boxOf(root), "width"), computed(boxOf(root), "height")];
      expect(sides(), "no size").toEqual([sizes.sm, sizes.sm]);
      const texts = Object.entries(sizes).map(([size, side]) => {
        update({ size });
        expect(sides(), size).toEqual([side, side]);
        const label = at({ part: "label" });
        return ["font-size", "line-height"].map((name) => Number.parseFloat(computed(label, name)));
      });
      for (const [index, [fontSize, line]] of texts.entries()) {
        expect(line, "the line is as high as the box").toBeGreaterThanOrEqual(
          Number.parseFloat(Object.values(sizes)[index]),
        );
        expect(fontSize, "the text").toBeGreaterThan(texts[index - 1]?.[0] ?? 0);
      }
    },
  },
  {
    id: "Checkbox.size.length",
    says: "a size of 40 or 2.5rem makes the box a square of 40 pixels",
    about: "variable --checkbox-size",
    status: "holds",
    fixture: checkbox({ size: 40 }),
    assert: ({ root, update }) => {
      expect(computed(boxOf(root), "width"), "a number").toBe("40px");
      update({ size: "2.5rem" });
      expect(computed(boxOf(root), "height"), "a length").toBe("40px");
      expect(root.hasAttribute("data-size"), "data-size").toBe(false);
    },
    decision: "Q432",
  },
  {
    id: "Checkbox.radius.scale",
    says: "radius rounds the box by a step of the scale or by a length",
    about: "prop radius",
    status: "holds",
    fixture: checkbox(),
    assert: ({ root, update }) => {
      const corner = () => computed(boxOf(root), "border-top-left-radius");
      radiusRounds(boxOf(root), update);
      update({ radius: undefined, vars: () => ({ root: { "--checkbox-radius": "9px" } }) });
      expect(corner(), "--checkbox-radius").toBe("9px");
    },
  },
  {
    id: "Checkbox.radius.default",
    says: "with no radius the box takes the theme's defaultRadius",
    about: "variable --checkbox-radius",
    status: "holds",
    fixture: { ...checkbox(), provider: { unbuilt: { theme: { defaultRadius: "xl" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(boxOf(root), "border-top-left-radius");
      expect(corner(), "the theme's").toBe(radiusLengths.xl);
      update({ radius: "xs" });
      expect(corner(), "its own").toBe(radiusLengths.xs);
    },
  },
  {
    id: "Checkbox.variant.colors",
    says: "a ticked box is painted in the color with filled, has a line and an icon of it with outline, and a light ground of it with no line with light",
    about: "variable --checkbox-icon-color",
    status: "holds",
    fixture: ticked({ color: olive }),
    assert: ({ root, at, update }) => {
      const colours = () => ({
        ground: settled(boxOf(root), "background-color"),
        line: settled(boxOf(root), "border-top-color"),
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
      expect(colours().ground, "every variant looks the same with no tick").toBe(plain.ground);
    },
  },
];

const surroundingEntries: readonly Entry[] = [
  {
    id: "Checkbox.form.submitted",
    says: "a form sends the input's value under its name while it is ticked, partly checked or not",
    about: "prop value",
    status: "holds",
    fixture: ticked({ name: "agree", value: "yes" }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        const sent = () => [...new FormData(form)];
        expect(sent(), "ticked").toEqual([["agree", "yes"]]);
        update({ indeterminate: true });
        expect(sent(), "ticked and partly checked").toEqual([["agree", "yes"]]);
        update({ checked: false });
        expect(sent(), "partly checked").toEqual([]);
      });
    },
  },
  {
    id: "Checkbox.accessibility.axe",
    says: "a Checkbox has no accessibility violation with a label, a description, an error, disabled, ticked or partly checked, nor when aria-label names it",
    about: "every part",
    status: "holds",
    fixture: unbuilt("Checkbox", { label: "Agree" }),
    assert: async ({ axe, update }) => {
      const states: readonly Props[] = [
        {},
        { description: "Helps", error: "Wrong" },
        { checked: true },
        { indeterminate: true },
        { disabled: true },
        { disabled: false, label: undefined, "aria-label": "Agree" },
      ];
      for (const state of states) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  },
];

const memberEntries: readonly Entry[] = [...groupEntries, ...cardEntries, ...indicatorEntries];

export const checkboxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...inlineFieldEntries({ component: "Checkbox", control: checkbox, inputOf }),
    thickBorderInError({ component: "Checkbox", control: checkbox, inputOf }),
    ...inlineVariantEntries({ component: "Checkbox", control: checkbox, inputOf }),
    ...toggleEntries({
      component: "Checkbox",
      control: checkbox,
      inputOf,
      paintedOf: boxOf,
      heights: sizes,
    }),
    ...inlineControlEntries({
      component: "Checkbox",
      control: checkbox,
      inputOf,
      markedControl: "a ticked box",
    }),
    ...stateEntries,
    ...iconEntries,
    ...lookEntries,
    ...surroundingEntries,
    ...memberEntries,
    ...inlineIconEntries({
      component: "Checkbox",
      prefix: "Checkbox.check-icon",
      icon: "CheckIcon",
      shape: "path",
      drawing: "d",
      paint: "stroke",
      drawnIn: "a ticked Checkbox",
    }),
  ],
};
