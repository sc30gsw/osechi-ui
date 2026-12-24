import { expect, vi } from "vite-plus/test";
import {
  boxOf,
  checkedIcon,
  dashOrTick,
  inputOf,
  inTheNextTask,
  sizes,
} from "#/spec/checkbox-readings.ts";
import { cardEntries } from "#/spec/checkbox-card-members.ts";
import { groupEntries } from "#/spec/checkbox-group-members.ts";
import { indicatorEntries } from "#/spec/checkbox-indicator-members.ts";
import {
  computed,
  fixture,
  paletteNames,
  radiusLengths,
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

const labelIn = ({ at }: Pick<Rendered, "at">) => at({ part: "label" });

const labelEntries: readonly Entry[] = [
  {
    id: "Checkbox.label.text",
    says: "label shows in a <label> whose for is the input's id, and a press on it ticks the box",
    about: "prop label",
    status: "holds",
    fixture: unbuilt("Checkbox", { label: "Agree" }),
    assert: ({ root, at }) => {
      const label = labelIn({ at });
      expect([label.localName, label.textContent], "the label").toEqual(["label", "Agree"]);
      expect(label.getAttribute("for"), "for").toBe(inputOf(root).id);
      expect(inputOf(root).id, "the id").not.toBe("");
      label.click();
      expect(inputOf(root).checked, "a press on the label").toBe(true);
    },
  },
  {
    id: "Checkbox.label.position",
    says: "labelPosition writes data-label-position on the root and on inner, right unless given, and puts the label after the box or before it",
    about: "prop labelPosition",
    status: "holds",
    fixture: unbuilt("Checkbox", { label: "Agree" }),
    assert: ({ root, at, update }) => {
      const marks = () =>
        [root, at({ part: "inner" })].map((element) => element.getAttribute("data-label-position"));
      const labelIsAfter = () =>
        labelIn({ at }).getBoundingClientRect().left >= boxOf(root).getBoundingClientRect().right;
      expect([marks(), labelIsAfter()], "unset").toEqual([["right", "right"], true]);
      update({ labelPosition: "left" });
      expect([marks(), labelIsAfter()], "left").toEqual([["left", "left"], false]);
      update({ labelPosition: "right" });
      expect([marks(), labelIsAfter()], "right").toEqual([["right", "right"], true]);
    },
  },
  {
    id: "Checkbox.label.disabled",
    says: "disabled writes data-disabled on the label and on its wrapper",
    about: "prop disabled",
    status: "holds",
    fixture: unbuilt("Checkbox", { label: "Agree" }),
    assert: ({ at, update }) => {
      const marks = () =>
        ["label", "labelWrapper"].map((part) => at({ part }).hasAttribute("data-disabled"));
      expect(marks(), "enabled").toEqual([false, false]);
      update({ disabled: true });
      expect(marks(), "disabled").toEqual([true, true]);
    },
  },
  {
    id: "Checkbox.label.none",
    says: "with no label, description or error none of the three renders",
    about: "prop label",
    status: "holds",
    fixture: checkbox(),
    assert: ({ all, update }) => {
      const shown = () =>
        ["label", "description", "error"].filter((part) => all({ part }).length > 0);
      expect(shown(), "none").toEqual([]);
      update({ label: "Agree", description: "Helps", error: "Wrong" });
      expect(shown(), "given").toEqual(["label", "description", "error"]);
    },
  },
  {
    id: "Checkbox.description.text",
    says: "description shows in the description part",
    about: "prop description",
    status: "holds",
    fixture: checkbox({ description: "Helps" }),
    assert: ({ at }) => {
      expect(at({ part: "description" }).textContent).toBe("Helps");
    },
  },
];

const describedBy = (root: Element) => inputOf(root).getAttribute("aria-describedby");

const errorEntries: readonly Entry[] = [
  {
    id: "Checkbox.error.text",
    says: "error shows in the error part, a polite live region",
    about: "prop error",
    status: "holds",
    fixture: checkbox({ error: "Wrong" }),
    assert: ({ at }) => {
      const error = at({ part: "error" });
      expect([error.textContent, error.getAttribute("aria-live")]).toEqual(["Wrong", "polite"]);
    },
  },
  {
    id: "Checkbox.error.boolean",
    says: "error={true} marks the input with data-error and shows no message, and the input is described by none",
    about: "prop error",
    status: "holds",
    fixture: checkbox({ error: true }),
    assert: ({ root, all }) => {
      expect(inputOf(root).hasAttribute("data-error"), "data-error").toBe(true);
      expect(all({ part: "error" }), "the message").toEqual([]);
      expect(describedBy(root), "described by").toBeNull();
    },
  },
  {
    id: "Checkbox.error.data",
    says: "an error writes data-error on the input, and error={false} none",
    about: "prop error",
    status: "holds",
    fixture: checkbox({ error: "Wrong" }),
    assert: ({ root, update }) => {
      expect(inputOf(root).hasAttribute("data-error"), "an error").toBe(true);
      update({ error: false });
      expect(inputOf(root).hasAttribute("data-error"), "false").toBe(false);
    },
  },
  {
    id: "Checkbox.error.styles",
    says: "an error gives the box a border of two pixels in the error colour, ticked or not, and with withErrorStyles={false} the box keeps its own",
    about: "prop withErrorStyles",
    status: "holds",
    fixture: checkbox(),
    assert: ({ root, update }) => {
      const border = () =>
        ["border-top-color", "border-top-width"].map((name) => settled(boxOf(root), name));
      const own = border();
      update({ error: true });
      const wrong = border();
      expect(wrong[0], "the colour of an error").not.toBe(own[0]);
      expect(wrong[1], "the width with an error").toBe("2px");
      update({ checked: true });
      expect(border(), "ticked").toEqual(wrong);
      update({ checked: false, withErrorStyles: false });
      expect(border(), "withErrorStyles={false}").toEqual(own);
    },
  },
  {
    id: "Checkbox.error.invalid",
    says: "an error writes aria-invalid on the input, no error none, and an aria-invalid of the caller's wins",
    about: "prop error",
    status: "holds",
    fixture: checkbox({ error: "Wrong" }),
    assert: ({ root, update }) => {
      const invalid = () => inputOf(root).getAttribute("aria-invalid");
      expect(invalid(), "an error").toBe("true");
      update({ "aria-invalid": "false" });
      expect(invalid(), "the caller's").toBe("false");
      update({ "aria-invalid": undefined, error: undefined });
      expect(invalid(), "no error").toBeNull();
    },
  },
  {
    id: "Checkbox.described-by.messages",
    says: "aria-describedby names the description, then the error, then the caller's own ids",
    about: "prop description",
    status: "holds",
    fixture: checkbox({
      id: "agree",
      description: "Helps",
      error: "Wrong",
      "aria-describedby": "terms",
    }),
    assert: ({ root, at, update }) => {
      expect(describedBy(root), "together").toBe("agree-description agree-error terms");
      for (const part of ["description", "error"]) {
        expect(at({ part }).id, part).toBe(`agree-${part}`);
      }
      update({ "aria-describedby": undefined, error: undefined });
      expect(describedBy(root), "the description").toBe("agree-description");
      update({ description: undefined, error: "Wrong" });
      expect(describedBy(root), "the error").toBe("agree-error");
      update({ error: undefined, "aria-describedby": "terms" });
      expect(describedBy(root), "the caller's").toBe("terms");
    },
  },
  {
    id: "Checkbox.described-by.none",
    says: "with no description, error or aria-describedby the input has no aria-describedby",
    about: "prop description",
    status: "holds",
    fixture: checkbox({ label: "Agree" }),
    assert: ({ root }) => {
      expect(inputOf(root).hasAttribute("aria-describedby")).toBe(false);
    },
  },
  {
    id: "Checkbox.id.given",
    says: "id names the input, and the label's for and the messages' ids follow it, as they follow the one the library makes with none or an empty one",
    about: "prop id",
    status: "holds",
    fixture: checkbox({ label: "Agree", description: "Helps", error: "Wrong" }),
    assert: ({ root, at, update }) => {
      const follows = (id: string) =>
        expect([
          labelIn({ at }).getAttribute("for"),
          at({ part: "description" }).id,
          at({ part: "error" }).id,
        ]).toEqual([id, `${id}-description`, `${id}-error`]);
      const made = inputOf(root).id;
      expect(made, "the library's").not.toBe("");
      follows(made);
      update({ id: "agree" });
      expect(inputOf(root).id, "the caller's").toBe("agree");
      follows("agree");
      update({ id: "" });
      expect(inputOf(root).id, "an empty one").toBe(made);
      follows(made);
    },
  },
];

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
        const label = labelIn({ at });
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
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(corner(), radius).toBe(length);
      }
      update({ radius: 5 });
      expect(corner(), "a number").toBe("5px");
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

const checkIconRef = vi.fn();

const checkIconIn = (box: PropsOf<"Box">, props: PropsOf<"CheckIcon"> = {}) =>
  fixture("Box", box, [fixture("CheckIcon", props)]);

const svgOf = (root: HTMLElement) => root.querySelector("svg") as SVGSVGElement;

const sizeOfSvg = (root: HTMLElement) => [
  computed(svgOf(root), "width"),
  computed(svgOf(root), "height"),
];

const checkIconEntries: readonly Entry[] = [
  {
    id: "Checkbox.check-icon.size",
    says: "size is the width and the height of a CheckIcon, a number of pixels written in rem or a CSS length, and a style of its own wins over it",
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({}, { size: 24 }),
    assert: ({ root, update }) => {
      expect(sizeOfSvg(root), "a number").toEqual(["24px", "24px"]);
      expect(svgOf(root).style.width, "as it is written").toBe("1.5rem");
      update({ size: "2rem" }, 1);
      expect(sizeOfSvg(root), "a length").toEqual(["32px", "32px"]);
      update({ style: { width: "10px", color: olive } }, 1);
      expect(sizeOfSvg(root), "a style over it").toEqual(["10px", "32px"]);
      expect(computed(svgOf(root), "color"), "the rest of the style").toBe(olive);
      update({ style: "height: 12px" }, 1);
      expect(sizeOfSvg(root), "a style in text over it").toEqual(["32px", "12px"]);
    },
  },
  {
    id: "Checkbox.check-icon.default-size",
    says: "a CheckIcon with no size writes no width and no height, so the element that holds it decides them",
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({ w: 48, h: 40 }),
    assert: ({ root }) => {
      const { width, height } = svgOf(root).style;
      expect([width, height], "its style").toEqual(["", ""]);
      expect(["width", "height"].filter((name) => svgOf(root).hasAttribute(name))).toEqual([]);
      expect(computed(svgOf(root), "width"), "in a box of 48 pixels").toBe("48px");
    },
  },
  {
    id: "Checkbox.check-icon.root",
    says: "a CheckIcon is one svg that takes the attributes, the class and the ref of an svg, and draws in the text colour what a ticked Checkbox draws",
    about: "export CheckIcon",
    status: "holds",
    fixture: fixture("Box", { style: { color: salmon } }, [
      fixture("CheckIcon", {
        id: "given",
        class: "spec-consumer",
        ref: (element: SVGSVGElement) => checkIconRef(element),
      }),
      ticked(),
    ]),
    assert: ({ root }) => {
      const icon = svgOf(root);
      const [drawn, drawnByCheckbox] = [...root.querySelectorAll("path")];
      expect(icon.id, "its id").toBe("given");
      expect(icon.classList.contains("spec-consumer"), "the given class").toBe(true);
      expect(checkIconRef.mock.calls, "what ref got").toEqual([[icon]]);
      expect(drawn.getAttribute("d"), "its drawing").toBe(drawnByCheckbox.getAttribute("d"));
      expect(computed(drawn, "stroke"), "its colour").toBe(salmon);
    },
  },
  {
    id: "Checkbox.check-icon.accessibility",
    says: 'a CheckIcon is hidden from assistive technology, and one given role="img", a name and aria-hidden="false" is an image with no accessibility violation',
    about: "export CheckIcon",
    status: "holds",
    fixture: checkIconIn({}, { size: "1rem" }),
    assert: async ({ root, update, axe }) => {
      expect(svgOf(root).getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      update({ role: "img", "aria-label": "Done", "aria-hidden": "false" }, 1);
      expect(svgOf(root).getAttribute("aria-hidden"), "the given aria-hidden").toBe("false");
      expect(await axe(), "a named image").toEqual([]);
    },
  },
];

const memberEntries: readonly Entry[] = [...groupEntries, ...cardEntries, ...indicatorEntries];

export const checkboxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...suite,
    ...labelEntries,
    ...errorEntries,
    ...stateEntries,
    ...iconEntries,
    ...lookEntries,
    ...surroundingEntries,
    ...memberEntries,
    ...checkIconEntries,
  ],
};
