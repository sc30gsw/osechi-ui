import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "disabled",
    "selected",
    "inRange",
    "firstInRange",
    "lastInRange",
    "size",
    "fullWidth",
    "children",
  ],
  parts: ["root"],
  variables: ["--dpc-size", "--dpc-fz"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type PickerControlEntry = FunctionEntry<typeof reference>;

const control = (props: Partial<PropsOf<"PickerControl">> = {}) =>
  fixture("PickerControl", props, "March");

const untypedControl = (props: Props) => unbuilt("PickerControl", props, "March");

const sizes = {
  xs: { height: "30px", width: 71.5, text: "12px" },
  sm: { height: "36px", width: 85.5, text: "14px" },
  md: { height: "42px", width: 99.5, text: "16px" },
  lg: { height: "48px", width: 113.5, text: "18px" },
  xl: { height: "54px", width: 127.5, text: "20px" },
} as const;

const rangeMarks = [
  ["selected", "data-selected", "selected"],
  ["inRange", "data-in-range", "in-range"],
  ["firstInRange", "data-first-in-range", "first-in-range"],
  ["lastInRange", "data-last-in-range", "last-in-range"],
] as const;

const flags = [
  ["disabled", "data-disabled", "disabled"],
  ["fullWidth", "data-full-width", "full-width"],
] as const;

const clicks = { count: 0 };

export const pickerControlSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "PickerControl",
      reference,
      fixture: untypedControl,
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("PickerControl", untypedControl),
    {
      id: "PickerControl.root.element",
      says: 'the root is a native button with type="button", and a type it is given replaces that',
      about: "part root",
      fixture: control(),
      assert: ({ root, update }) => {
        expect(root.localName, "root tag").toBe("button");
        expect(root.getAttribute("type"), "type").toBe("button");
        update({ type: "submit" });
        expect(root.getAttribute("type"), "a given type").toBe("submit");
      },
      status: "holds",
    },
    {
      id: "PickerControl.root.marker",
      says: "the root carries data-picker-control",
      about: "part root",
      fixture: control(),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-picker-control"), "data-picker-control").toBe(true);
      },
      status: "holds",
    },
    {
      id: "PickerControl.children.content",
      says: "the root shows its children",
      about: "prop children",
      fixture: control(),
      assert: ({ root }) => {
        expect(root.textContent).toBe("March");
      },
      status: "holds",
    },
    {
      id: "PickerControl.size.scale",
      says: "each size from xs to xl makes the control 30, 36, 42, 48 or 54 pixels high and seven thirds of that and a pixel and a half wide, and no size is sm",
      about: "prop size",
      fixture: control(),
      assert: ({ root, update }) => {
        const box = () => ({
          height: computed(root, "height"),
          width: Number.parseFloat(computed(root, "width")),
        });
        expect(box(), "no size").toEqual({ height: sizes.sm.height, width: sizes.sm.width });
        for (const [size, { height, width }] of Object.entries(sizes)) {
          update({ size });
          expect(box(), size).toEqual({ height, width });
          expect(root.getAttribute("data-size"), "data-size").toBe(size);
        }
      },
      status: "holds",
    },
    {
      id: "PickerControl.size.variable",
      says: "a size of a number of pixels or a CSS length reaches the control through --dpc-size",
      about: "variable --dpc-size",
      fixture: control({ size: 40 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--dpc-size"), "--dpc-size of a number").toBe(pixelsInRem(40));
        expect(computed(root, "height"), "height of a number").toBe("40px");
        update({ size: "5rem" });
        expect(computed(root, "height"), "height of a length").toBe("80px");
      },
      status: "holds",
    },
    {
      id: "PickerControl.size.text",
      says: "the text takes the font size of the size's name, grows with a size that is a length, and is what vars gives --dpc-fz",
      about: "variable --dpc-fz",
      fixture: control(),
      assert: ({ root, update }) => {
        for (const [size, { text }] of Object.entries(sizes)) {
          update({ size });
          expect(computed(root, "font-size"), size).toBe(text);
        }
        update({ size: 72 });
        expect(computed(root, "font-size"), "a number").toBe("28px");
        update({ vars: () => ({ root: { "--dpc-fz": "11px" } }) });
        expect(computed(root, "font-size"), "given by vars").toBe("11px");
      },
      status: "holds",
    },
    ...rangeMarks.map(([prop, attribute, area]): PickerControlEntry => ({
      id: `PickerControl.${area}.data`,
      says: `${prop} writes ${attribute}, false takes it back, and disabled takes it off`,
      about: `prop ${prop}`,
      fixture: control(),
      assert: ({ root, update }) => {
        expect(root.hasAttribute(attribute), "unset").toBe(false);
        update({ [prop]: true });
        expect(root.hasAttribute(attribute), "set").toBe(true);
        update({ [prop]: false });
        expect(root.hasAttribute(attribute), "false").toBe(false);
        update({ [prop]: true, disabled: true });
        expect(root.hasAttribute(attribute), "disabled").toBe(false);
      },
      status: "holds",
    })),
    ...flags.map(([prop, attribute, area]): PickerControlEntry => ({
      id: `PickerControl.${area}.data`,
      says: `${prop} writes ${attribute}, and false takes it back`,
      about: `prop ${prop}`,
      fixture: control({ [prop]: true }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute(attribute), "set").toBe(true);
        update({ [prop]: false });
        expect(root.hasAttribute(attribute), "false").toBe(false);
      },
      status: "holds",
    })),
    {
      id: "PickerControl.in-range.selected",
      says: "a selected control in a range has data-selected and no data-in-range",
      about: "prop inRange",
      fixture: control({ inRange: true, selected: true }),
      assert: ({ root, update }) => {
        const marks = () => [
          root.hasAttribute("data-selected"),
          root.hasAttribute("data-in-range"),
        ];
        expect(marks(), "selected").toEqual([true, false]);
        update({ selected: false });
        expect(marks(), "no longer selected").toEqual([false, true]);
      },
      status: "holds",
    },
    {
      id: "PickerControl.selected.pressed",
      says: "aria-pressed says whether the control is selected, a disabled one is not, and one it is given replaces it",
      about: "prop selected",
      fixture: control(),
      assert: ({ root, update }) => {
        expect(root.getAttribute("aria-pressed"), "unselected").toBe("false");
        update({ selected: true });
        expect(root.getAttribute("aria-pressed"), "selected").toBe("true");
        update({ disabled: true });
        expect(root.getAttribute("aria-pressed"), "disabled").toBe("false");
        update({ "aria-pressed": "mixed" });
        expect(root.getAttribute("aria-pressed"), "given").toBe("mixed");
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "PickerControl.full-width.box",
      says: "fullWidth fills the width of the parent and keeps the height of the size",
      about: "prop fullWidth",
      fixture: control({ fullWidth: true }),
      assert: ({ root, container }) => {
        container.style.width = "200px";
        expect([computed(root, "width"), computed(root, "height")]).toEqual(["200px", "36px"]);
      },
      status: "holds",
    },
    {
      id: "PickerControl.disabled.native",
      says: "a disabled control has the disabled attribute, takes no focus and calls no onClick",
      about: "prop disabled",
      fixture: control({
        disabled: true,
        onClick: () => {
          clicks.count += 1;
        },
      }),
      assert: ({ root, update }) => {
        const pressed = () => {
          clicks.count = 0;
          root.focus();
          root.click();
          return [document.activeElement === root, clicks.count];
        };
        expect(root.hasAttribute("disabled"), "disabled").toBe(true);
        expect(pressed(), "disabled: focused, clicks").toEqual([false, 0]);
        update({ disabled: false });
        expect(pressed(), "enabled: focused, clicks").toEqual([true, 1]);
      },
      status: "holds",
    },
    {
      id: "PickerControl.disabled.group",
      says: "inside a disabled fieldset it looks as it does with its own disabled prop",
      about: "prop disabled",
      fixture: control(still),
      assert: ({ root, container, update }) => {
        const look = () =>
          ["opacity", "cursor", "text-decoration-line"].map((property) => computed(root, property));
        const enabled = look();
        update({ disabled: true });
        const disabled = look();
        update({ disabled: false });
        expect(look(), "enabled again").toEqual(enabled);
        const group = document.createElement("fieldset");
        group.disabled = true;
        container.replaceWith(group);
        group.append(container);
        const grouped = look();
        group.replaceWith(container);
        expect(grouped, "in a disabled fieldset").toEqual(disabled);
        expect(grouped, "against an enabled one").not.toEqual(enabled);
      },
      status: "holds",
    },
    {
      id: "PickerControl.unstyled.keeps",
      says: "unstyled drops the look and keeps the stable class, the type and the data attributes",
      about: "every part",
      fixture: control({ unstyled: true, selected: true, ...still }),
      assert: ({ root, classOf, update }) => {
        expect(computed(root, "height"), "height").not.toBe("36px");
        expect(root.classList.contains(classOf({ part: "root" })), "stable class").toBe(true);
        expect(root.getAttribute("type"), "type").toBe("button");
        expect(root.hasAttribute("data-selected"), "data-selected").toBe(true);
        update({ unstyled: false });
        expect(computed(root, "height"), "height with the look").toBe("36px");
      },
      status: "holds",
    },
    {
      id: "PickerControl.accessibility.axe",
      says: "a control, a selected one and one in a range have no accessibility violation",
      about: "every part",
      fixture: control(still),
      assert: async ({ update, axe }) => {
        expect(await axe(), "a control").toEqual([]);
        update({ selected: true });
        expect(await axe(), "selected").toEqual([]);
        update({ selected: false, inRange: true });
        expect(await axe(), "in a range").toEqual([]);
      },
      status: "holds",
    },
  ],
};
