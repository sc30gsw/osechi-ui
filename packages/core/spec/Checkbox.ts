import { expect } from "vite-plus/test";
import { boxOf, checkedIcon, dashOrTick, inputOf, sizes } from "#/spec/checkbox-readings.ts";
import { checkIconEntries } from "#/spec/check-icon-members.ts";
import { inTheNextTask, radiusRounds } from "#/spec/inline-control-readings.ts";
import { inlineFieldEntries } from "#/spec/inline-field-members.ts";
import { cardEntries } from "#/spec/checkbox-card-members.ts";
import { groupEntries } from "#/spec/checkbox-group-members.ts";
import { indicatorEntries } from "#/spec/checkbox-indicator-members.ts";
import { computed, paletteNames, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, settled } from "#/spec/shared.ts";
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

const { olive, salmon } = testColours;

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

const seen: string[] = [];

const hears = {
  onClick: () => seen.push("click"),
  onChange: (event: Event) =>
    seen.push(`change ${String((event.currentTarget as HTMLInputElement).checked)}`),
};

const stateEntries: readonly Entry[] = [
  {
    id: "Checkbox.checked.held",
    says: "checked ticks the box and writes data-checked on the root, and checked={false} neither",
    about: "prop checked",
    status: "holds",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const state = () => [inputOf(root).checked, root.hasAttribute("data-checked")];
      expect(state(), "true").toEqual([true, true]);
      update({ checked: false });
      expect(state(), "false").toEqual([false, false]);
    },
  },
  {
    id: "Checkbox.checked.refused",
    says: "a press the app does not take calls onChange once with the new state in its event, and the box is as it was",
    about: "prop checked",
    status: "holds",
    fixture: checkbox({ checked: false, onChange: hears.onChange }),
    assert: async ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      expect(seen, "onChange").toEqual(["change true"]);
      await inTheNextTask();
      expect(inputOf(root).checked, "the box").toBe(false);
      expect(root.hasAttribute("data-checked"), "data-checked").toBe(false);
    },
  },
  {
    id: "Checkbox.checked.default",
    says: "defaultChecked ticks the box at the start, a press takes the tick away, and the root has no data-checked",
    about: "prop defaultChecked",
    status: "holds",
    fixture: checkbox({ defaultChecked: true }),
    assert: async ({ root }) => {
      const state = () => [inputOf(root).checked, root.hasAttribute("data-checked")];
      expect(state(), "at the start").toEqual([true, false]);
      inputOf(root).click();
      await inTheNextTask();
      expect(state(), "pressed").toEqual([false, false]);
    },
  },
  {
    id: "Checkbox.events.change",
    says: "a press calls onClick, then onChange, once each, and the event's input holds the new state",
    about: "prop onChange",
    status: "holds",
    fixture: checkbox(hears),
    assert: ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      inputOf(root).click();
      expect(seen).toEqual(["click", "change true", "click", "change false"]);
    },
  },
  {
    id: "Checkbox.read-only.held",
    says: "with readOnly and checked the box follows the app alone: a press calls no onChange and changes nothing, and the input has the readonly attribute",
    about: "prop readOnly",
    status: "holds",
    fixture: checkbox({ readOnly: true, checked: false, onChange: hears.onChange }),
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
    id: "Checkbox.read-only.own",
    says: "with readOnly and defaultChecked a press calls onClick alone and the box stays ticked",
    about: "prop readOnly",
    status: "holds",
    fixture: checkbox({ readOnly: true, defaultChecked: true, ...hears }),
    assert: ({ root }) => {
      seen.length = 0;
      inputOf(root).click();
      expect(seen, "calls").toEqual(["click"]);
      expect(inputOf(root).checked, "the box").toBe(true);
    },
  },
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
    id: "Checkbox.disabled.input",
    says: "disabled disables the input",
    about: "prop disabled",
    status: "holds",
    fixture: checkbox({ disabled: true }),
    assert: ({ root, update }) => {
      expect(inputOf(root).disabled, "true").toBe(true);
      update({ disabled: false });
      expect(inputOf(root).disabled, "false").toBe(false);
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
  {
    id: "Checkbox.wrapper-props.root",
    says: "wrapperProps go on the root, over the attributes it has, with their class and style beside its own, and rootRef receives the root",
    about: "prop wrapperProps",
    status: "holds",
    fixture: (() => {
      const given: { root?: Element } = {};
      return checkbox({
        rootRef: (element: Element) => {
          given.root = element;
          element.setAttribute("data-referred", "");
        },
        attributes: { root: { title: "under" } },
        wrapperProps: { title: "over", class: "given", style: { color: salmon } },
      });
    })(),
    assert: ({ root, classOf }) => {
      expect(root.title, "title").toBe("over");
      expect(root.classList.contains("given"), "class").toBe(true);
      expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      expect(computed(root, "color"), "style").toBe(salmon);
      expect(root.hasAttribute("data-referred"), "rootRef").toBe(true);
    },
  },
  {
    id: "Checkbox.inert.both",
    says: "inert goes on the root and on the input",
    about: "every part",
    status: "holds",
    fixture: checkbox({ inert: true }),
    assert: ({ root }) => {
      expect([root.hasAttribute("inert"), inputOf(root).hasAttribute("inert")]).toEqual([
        true,
        true,
      ]);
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
    id: "Checkbox.size.target",
    says: "the area that takes a press is at least 24 by 24 pixels at every size",
    about: "prop size",
    status: "holds",
    fixture: checkbox({ m: 40 }),
    assert: ({ root, update }) => {
      for (const size of Object.keys(sizes)) {
        update({ size });
        const box = boxOf(root).getBoundingClientRect();
        const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
        const reach = 11.5;
        for (const [dx, dy] of [
          [reach, 0],
          [-reach, 0],
          [0, reach],
          [0, -reach],
        ]) {
          expect(document.elementFromPoint(x + dx, y + dy), `${size} at ${dx}, ${dy}`).toBe(
            inputOf(root),
          );
        }
      }
    },
    decision: "Q81",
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
    id: "Checkbox.variant.data",
    says: "variant writes data-variant on the root, filled unless given, and one the component does not list is drawn and written as filled",
    about: "prop variant",
    status: "holds",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const marks = () => [
        root.getAttribute("data-variant"),
        settled(boxOf(root), "background-color"),
      ];
      const filled = marks();
      expect(filled[0], "unset").toBe("filled");
      update({ variant: "outline" });
      expect(root.getAttribute("data-variant"), "outline").toBe("outline");
      update({ variant: "unknown" });
      expect(marks(), "not listed").toEqual(filled);
    },
    decision: "Q432",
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
  {
    id: "Checkbox.color.palettes",
    says: "each palette gives a ticked box a colour of its own",
    about: "prop color",
    status: "holds",
    fixture: ticked(),
    assert: ({ root, update }) => {
      const painted = paletteNames.map((color) => {
        update({ color });
        return settled(boxOf(root), "background-color");
      });
      expect(new Set(painted).size, "colours").toBe(paletteNames.length);
    },
  },
  {
    id: "Checkbox.color.value",
    says: "color paints a ticked box in a CSS colour or a palette's shade",
    about: "prop color",
    status: "holds",
    fixture: ticked({ color: olive }),
    assert: ({ root, update }) => {
      const ground = () => settled(boxOf(root), "background-color");
      expect(ground(), "a CSS colour").toBe(olive);
      update({ color: "red.8" });
      const shade = ground();
      expect(shade, "a shade").not.toBe(olive);
      update({ color: "red" });
      expect(ground(), "the palette's own").not.toBe(shade);
    },
  },
  {
    id: "Checkbox.color.primary",
    says: "with no color a ticked box is painted in the theme's primary colour",
    about: "prop color",
    status: "holds",
    fixture: { ...ticked(), provider: { unbuilt: { theme: { primaryColor: "teal" } } } },
    assert: ({ root, update }) => {
      const ground = () => settled(boxOf(root), "background-color");
      const unset = ground();
      update({ color: "teal" });
      expect(ground(), "the primary palette").toBe(unset);
      update({ color: "red" });
      expect(ground(), "another").not.toBe(unset);
    },
  },
  {
    id: "Checkbox.icon-color.given",
    says: "iconColor paints the icon in a palette, a shade or a CSS colour, over the variant's own, through --checkbox-icon-color",
    about: "prop iconColor",
    status: "holds",
    fixture: ticked({ iconColor: salmon }),
    assert: ({ root, at, update }) => {
      const icon = () => settled(at({ part: "icon" }), "color");
      for (const variant of ["filled", "light", "outline"]) {
        update({ variant });
        expect(icon(), variant).toBe(salmon);
      }
      update({ iconColor: "red.8" });
      const shade = icon();
      expect(shade, "a shade").not.toBe(salmon);
      expect(settled(boxOf(root), "background-color"), "the box").not.toBe(shade);
      update({ iconColor: "red" });
      expect([shade, salmon], "a palette").not.toContain(icon());
    },
  },
  {
    id: "Checkbox.auto-contrast.given",
    says: "autoContrast is on unless false is given: the icon on a yellow box has the colour with contrast, and with false the theme's white",
    about: "prop autoContrast",
    status: "holds",
    fixture: ticked({ color: "yellow" }),
    assert: ({ at, update }) => {
      const icon = () => settled(at({ part: "icon" }), "color");
      const unset = icon();
      update({ autoContrast: false });
      expect(icon(), "false").not.toBe(unset);
      update({ autoContrast: true });
      expect(icon(), "true").toBe(unset);
    },
    decision: "Q79",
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

const inGroup = (group: Props, box: Props) =>
  unbuilt("CheckboxGroup", { label: "Cities", ...group }, [
    unbuilt("Checkbox", { label: "Tokyo", value: "tyo", ...box }),
  ]);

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
    id: "Checkbox.form.reset",
    says: "a reset of the form brings defaultChecked back, and leaves a box whose app holds checked as the app has it",
    about: "prop defaultChecked",
    status: "holds",
    fixture: checkbox({ defaultChecked: true }),
    assert: ({ root, update }) => {
      inAForm(root, (form) => {
        inputOf(root).click();
        form.reset();
        expect(inputOf(root).checked, "defaultChecked").toBe(true);
        update({ checked: true });
        update({ checked: false });
        form.reset();
        expect(inputOf(root).checked, "the app's").toBe(false);
      });
    },
  },
  {
    id: "Checkbox.group.item",
    says: "in a Checkbox.Group a box is ticked, with data-checked, when the group's value has its value, whatever its own checked is",
    about: "prop value",
    status: "holds",
    fixture: inGroup({ value: ["tyo"] }, { checked: false }),
    assert: ({ at, update }) => {
      const root = () => at({ of: "Checkbox", part: "root" });
      const state = () => [inputOf(root()).checked, root().hasAttribute("data-checked")];
      expect(state(), "in the value").toEqual([true, true]);
      update({ value: [] });
      expect(state(), "not in the value").toEqual([false, false]);
    },
  },
  {
    id: "Checkbox.group.item-size",
    says: "in a Checkbox.Group a box takes its own size, or else the group's",
    about: "prop size",
    status: "holds",
    fixture: inGroup({ size: "lg" }, {}),
    assert: ({ at, update }) => {
      const root = () => at({ of: "Checkbox", part: "root" });
      const marks = () => [
        root().getAttribute("data-size"),
        computed(boxOf(root()), "width"),
        computed(at({ of: "Checkbox", part: "label" }), "font-size"),
      ];
      expect(marks(), "the group's").toEqual(["lg", sizes.lg, "18px"]);
      update({ size: "xs" }, 1);
      expect(marks(), "its own").toEqual(["xs", sizes.xs, "12px"]);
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
    ...stateEntries,
    ...iconEntries,
    ...lookEntries,
    ...surroundingEntries,
    ...memberEntries,
    ...checkIconEntries,
  ],
};
