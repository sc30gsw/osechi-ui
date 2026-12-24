import { expect } from "vite-plus/test";
import { inTheNextTask } from "#/spec/checkbox-readings.ts";
import { computed, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const card = (props: Props = {}) => unbuilt("CheckboxCard", props, "Tokyo");

const inGroup = (group: Props, props: Props) =>
  unbuilt("CheckboxGroup", { label: "Cities", ...group }, [
    unbuilt("CheckboxCard", { value: "tyo", ...props }, "Tokyo"),
  ]);

const cardIn = ({ at }: Pick<Rendered, "at">) => at({ of: "CheckboxCard", part: "root" });

const stateOf = (element: Element) => [
  element.getAttribute("aria-checked"),
  element.hasAttribute("data-checked"),
];

const checked = ["true", true];
const unchecked = ["false", false];

const heard: string[] = [];

const hears = {
  onClick: () => heard.push("click"),
  onChange: (value: boolean) => heard.push(`change ${String(value)}`),
};

async function press(element: HTMLElement) {
  element.click();
  await inTheNextTask();
}

type Body = Omit<MemberEntry, "id" | "about" | "status">;

const entry = (name: string, body: Body): MemberEntry => ({
  about: "every part",
  status: "holds",
  id: `Checkbox.card.${name}`,
  ...body,
  says: `Checkbox.Card: ${body.says}`,
});

const suite = memberSuite({
  component: "CheckboxCard",
  id: (area) => `Checkbox.card.${area.replace(".", "-")}`,
  reference: {
    props: [],
    parts: ["root"],
    variables: ["--card-radius"],
    exports: [],
    polymorphic: false,
  },
  fixture: card,
  statuses: { ...layoutStatuses, "static classes": "holds" },
});

const ownEntries: readonly MemberEntry[] = [
  entry("root-children", {
    says: "children render in a button of type button with role checkbox",
    fixture: card(),
    assert: ({ root }) => {
      expect([
        root.localName,
        root.getAttribute("type"),
        root.getAttribute("role"),
        root.textContent,
      ]).toEqual(["button", "button", "checkbox", "Tokyo"]);
    },
  }),
  entry("checked-held", {
    says: "checked writes aria-checked and data-checked, and checked={false} writes aria-checked false alone",
    fixture: card({ checked: true }),
    assert: ({ root, update }) => {
      expect(stateOf(root), "true").toEqual(checked);
      update({ checked: false });
      expect(stateOf(root), "false").toEqual(unchecked);
    },
  }),
  entry("checked-refused", {
    says: "a press the app does not take calls onChange with the opposite, and the card is as it was",
    fixture: card({ checked: false, onChange: hears.onChange }),
    assert: async ({ root }) => {
      heard.length = 0;
      await press(root);
      await press(root);
      expect(heard, "onChange").toEqual(["change true", "change true"]);
      expect(stateOf(root), "the card").toEqual(unchecked);
    },
  }),
  entry("checked-default", {
    says: "defaultChecked checks it at the start, and a press calls onClick, then onChange with false, and unchecks it",
    fixture: card({ defaultChecked: true, ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      expect(stateOf(root), "at the start").toEqual(checked);
      await press(root);
      expect(stateOf(root), "pressed").toEqual(unchecked);
      expect(heard, "calls").toEqual(["click", "change false"]);
    },
  }),
  entry("checked-keys", {
    says: "Space and Enter are left to the browser's button, which turns each into one press: neither is prevented, and none toggles it by itself",
    fixture: card(hears),
    assert: ({ root }) => {
      heard.length = 0;
      expect(root, "the element").toBeInstanceOf(HTMLButtonElement);
      for (const key of [" ", "Enter"]) {
        for (const type of ["keydown", "keyup"]) {
          const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
          expect(root.dispatchEvent(event), `${type} of ${JSON.stringify(key)}`).toBe(true);
        }
      }
      expect(heard, "calls").toEqual([]);
    },
  }),
  entry("indeterminate-mixed", {
    says: "indeterminate writes aria-checked mixed and data-indeterminate, whatever checked is, and false leaves checked's own state",
    fixture: card({ indeterminate: true }),
    assert: ({ root, update }) => {
      const mixed = () => [
        root.getAttribute("aria-checked"),
        root.hasAttribute("data-indeterminate"),
      ];
      expect(mixed(), "alone").toEqual(["mixed", true]);
      update({ checked: true });
      expect(mixed(), "beside checked").toEqual(["mixed", true]);
      update({ indeterminate: false });
      expect(mixed(), "false").toEqual(["true", false]);
    },
  }),
  entry("group-item", {
    says: "in a Checkbox.Group it is checked when the group's value has its value, and a press takes the value out and calls its own onChange with false",
    fixture: inGroup({ defaultValue: ["tyo"] }, { onChange: hears.onChange }),
    assert: async (rendered) => {
      heard.length = 0;
      expect(stateOf(cardIn(rendered)), "in the value").toEqual(checked);
      await press(cardIn(rendered));
      expect(stateOf(cardIn(rendered)), "taken out").toEqual(unchecked);
      expect(heard, "onChange").toEqual(["change false"]);
    },
  }),
  entry("group-over", {
    says: "in a Checkbox.Group its own checked wins over the group's value",
    fixture: inGroup({ value: ["tyo"] }, { checked: false }),
    assert: (rendered) => {
      expect(stateOf(cardIn(rendered)), "false over the value").toEqual(unchecked);
      rendered.update({ checked: undefined }, 1);
      expect(stateOf(cardIn(rendered)), "none").toEqual(checked);
    },
  }),
  entry("disabled-button", {
    says: "disabled disables the button, and a press changes nothing",
    fixture: card({ disabled: true, ...hears }),
    assert: async ({ root }) => {
      heard.length = 0;
      await press(root);
      expect(root.matches(":disabled"), "disabled").toBe(true);
      expect([stateOf(root), heard]).toEqual([unchecked, []]);
    },
  }),
  entry("border-with", {
    says: "withBorder, on unless false is given, writes data-with-border and draws a line of one pixel",
    fixture: card(),
    assert: ({ root, update }) => {
      const line = () => [
        root.hasAttribute("data-with-border"),
        computed(root, "border-top-width"),
        computed(root, "border-top-style"),
      ];
      expect(line(), "unset").toEqual([true, "1px", "solid"]);
      update({ withBorder: false });
      expect(line(), "false").toEqual([false, "0px", "none"]);
    },
  }),
  entry("radius-scale", {
    says: "radius rounds the corners by a step of the scale or a length through --card-radius, and the theme's defaultRadius does with none",
    fixture: { ...card(), provider: { unbuilt: { theme: { defaultRadius: "xl" } } } },
    assert: ({ root, update }) => {
      const corner = () => computed(root, "border-top-left-radius");
      expect(corner(), "the theme's").toBe(radiusLengths.xl);
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(corner(), radius).toBe(length);
      }
      update({ radius: 5 });
      expect(corner(), "a number").toBe("5px");
    },
  }),
  entry("accessibility-axe", {
    says: "a card has no accessibility violation unchecked, checked, partly checked or disabled",
    fixture: card(),
    assert: async ({ axe, update }) => {
      for (const state of [{}, { checked: true }, { indeterminate: true }, { disabled: true }]) {
        update(state);
        expect(await axe(), JSON.stringify(state)).toEqual([]);
      }
    },
  }),
];

export const cardEntries: readonly MemberEntry[] = [...suite, ...ownEntries];
