import { expect } from "vite-plus/test";
import { noViolationInAnyState } from "#/spec/radio-readings.ts";
import { entryOf, inTheNextTask, press, radiusRounds } from "#/spec/inline-control-readings.ts";
import { computed, radiusLengths, unbuilt } from "#/spec/fixtures.ts";
import type { Props, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const card = (props: Props = {}) => unbuilt("RadioCard", props, "Tokyo");

const inGroup = (group: Props, props: Props) =>
  unbuilt("RadioGroup", { label: "Cities", ...group }, [
    unbuilt("RadioCard", { value: "tyo", ...props }, "Tokyo"),
    unbuilt("RadioCard", { value: "osa" }, "Osaka"),
  ]);

const cardsIn = (root: Element) => [
  ...root.querySelectorAll<HTMLButtonElement>('button[role="radio"]'),
];

const cardIn = ({ root }: Pick<Rendered, "root">) => cardsIn(root)[0];

async function arrow(element: Element, key: string) {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  await inTheNextTask();
  return event.defaultPrevented;
}

const stateOf = (element: Element) => [
  element.getAttribute("aria-checked"),
  element.hasAttribute("data-checked"),
];

const checked = ["true", true];
const unchecked = ["false", false];

const heard: string[] = [];

const hears = {
  onClick: () => heard.push("click"),
};

const entry = entryOf("Radio", "Card");

const suite = memberSuite({
  component: "RadioCard",
  id: (area) => `Radio.card.${area.replace(".", "-")}`,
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
    says: "children render in a button of type button with role radio",
    fixture: card(),
    assert: ({ root }) => {
      expect([
        root.localName,
        root.getAttribute("type"),
        root.getAttribute("role"),
        root.textContent,
      ]).toEqual(["button", "button", "radio", "Tokyo"]);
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
  entry("checked-pressed", {
    says: "a press calls onClick and changes nothing by itself: with no group the card shows its checked alone",
    fixture: card({ checked: false, ...hears }),
    assert: async ({ root, update }) => {
      heard.length = 0;
      await press(root);
      expect([heard, stateOf(root)], "false").toEqual([["click"], unchecked]);
      update({ checked: undefined });
      await press(root);
      expect(stateOf(root), "none").toEqual(unchecked);
    },
  }),
  entry("checked-keys", {
    says: "Space and Enter are left to the browser's button, which turns each into one press: neither is prevented, and none chooses by itself",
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
  entry("name-attribute", {
    says: "name is the button's, and in a Radio.Group the group's unless given",
    fixture: inGroup({ name: "city" }, {}),
    assert: (rendered) => {
      expect(cardIn(rendered).name, "the group's").toBe("city");
      rendered.update({ name: "own" }, 1);
      expect(cardIn(rendered).name, "its own").toBe("own");
    },
  }),
  entry("group-item", {
    says: "in a Radio.Group it is chosen when the group's value is its value, and a press on another card moves the choice there",
    fixture: inGroup({ defaultValue: "tyo" }, {}),
    assert: async ({ root }) => {
      const states = () => cardsIn(root).map(stateOf);
      expect(states(), "the value").toEqual([checked, unchecked]);
      await press(cardsIn(root)[1]);
      expect(states(), "pressed").toEqual([unchecked, checked]);
    },
  }),
  entry("group-over", {
    says: "in a Radio.Group its own checked wins over the group's value",
    fixture: inGroup({ value: "tyo" }, { checked: false }),
    assert: (rendered) => {
      expect(stateOf(cardIn(rendered)), "false over the value").toEqual(unchecked);
      rendered.update({ checked: undefined }, 1);
      expect(stateOf(cardIn(rendered)), "none").toEqual(checked);
    },
  }),
  entry("group-order", {
    says: "a press calls the card's onClick, then the group's onChange",
    fixture: inGroup({ onChange: (value: string) => heard.push(`change ${value}`) }, hears),
    assert: async (rendered) => {
      heard.length = 0;
      await press(cardIn(rendered));
      expect(heard).toEqual(["click", "change tyo"]);
    },
  }),
  entry("tab-stop", {
    says: "in a Radio.Group one card has tabindex 0 and the others -1, a tabindex of its own wins, and with no group a card has none",
    fixture: inGroup({ value: "osa" }, {}),
    assert: async ({ root, update, beside }) => {
      const stops = () => cardsIn(root).map((each) => each.getAttribute("tabindex"));
      expect(stops(), "the chosen card").toEqual(["-1", "0"]);
      update({ value: null });
      await inTheNextTask();
      expect(stops(), "nothing chosen").toEqual(["0", "-1"]);
      update({ tabindex: 0 }, 1);
      update({ value: "osa" });
      await inTheNextTask();
      expect(stops(), "its own").toEqual(["0", "0"]);
      const alone = beside(card());
      const lone = cardsIn(document.body).find((each) => !root.contains(each));
      expect(lone?.getAttribute("tabindex"), "no group").toBe(null);
      alone.unmount();
    },
    decision: "Q102",
  }),
  entry("arrow-keys", {
    says: "in a Radio.Group an arrow key focuses the next card and asks for its value, and an onKeyDown that prevents the default stops it",
    fixture: inGroup({ defaultValue: "tyo" }, {}),
    assert: async ({ root, update }) => {
      const [tokyo, osaka] = cardsIn(root);
      const at = () => [document.activeElement === osaka, stateOf(osaka)];
      tokyo.focus();
      expect(await arrow(tokyo, "ArrowDown"), "kept from the browser").toBe(true);
      expect(at(), "Down").toEqual([true, checked]);
      await arrow(osaka, "ArrowRight");
      expect(at(), "Right, round the end").toEqual([false, unchecked]);
      update({ onKeyDown: (event: KeyboardEvent) => event.preventDefault() }, 1);
      await arrow(tokyo, "ArrowDown");
      expect(at(), "prevented").toEqual([false, unchecked]);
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
    says: "withBorder, on unless false is given, writes data-with-border and keeps a border of one pixel",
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
      radiusRounds(root, update);
    },
  }),
  entry("accessibility-axe", {
    says: "a card has no accessibility violation unchecked, checked or disabled",
    fixture: card(),
    assert: async ({ axe, update }) => {
      await noViolationInAnyState({ axe, update });
    },
  }),
];

export const cardEntries: readonly MemberEntry[] = [...suite, ...ownEntries];
