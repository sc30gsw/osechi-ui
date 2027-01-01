import { expect } from "vite-plus/test";
import { computed, unbuilt, atRest } from "#/spec/fixtures.ts";
import type { Children, Node, Props, Rendered } from "#/spec/format.ts";
import { item, type MenuEntry, menuIsShown, openedMenu } from "#/spec/menu-reference.ts";
import { soon } from "#/spec/popover-reference.ts";

const heard: unknown[] = [];

const hears = (next: unknown) => void heard.push(next);

const holds = (entry: Omit<MenuEntry, "status">): MenuEntry => ({
  ...entry,
  assert: async (rendered) => {
    heard.length = 0;
    await entry.assert(rendered);
  },
  status: "holds",
});

const checkbox = (name: Children, props: Props = {}): Node<"MenuCheckboxItem"> =>
  unbuilt("MenuCheckboxItem", props, name);

const radio = (value: string, props: Props = {}): Node<"MenuRadioItem"> =>
  unbuilt("MenuRadioItem", { value, ...props }, value);

type Kind = "MenuCheckboxItem" | "MenuRadioItem";

const rows = ({ all }: Rendered, of: Kind) => all({ of, part: "root" });

const checkedIn = (rendered: Rendered, of: Kind) =>
  rows(rendered, of)
    .filter((row) => row.getAttribute("aria-checked") === "true")
    .map((row) => row.textContent);

const showsChecked = (rendered: Rendered, of: Kind, names: readonly string[]) =>
  soon(() => expect(checkedIn(rendered, of)).toEqual(names));

const press = (rendered: Rendered, of: Kind, index: number) => rows(rendered, of)[index].click();

const roomsIn = (row: HTMLElement) =>
  [...row.children].filter((child) => child.className.includes("ndicator")).length;

export const menuChecks: readonly MenuEntry[] = [
  holds({
    id: "Menu.checkbox-item.role",
    says: "a checkbox item is a menuitemcheckbox and a button with type button, and aria-checked and data-checked say whether it is checked",
    about: "export MenuCheckboxItem",
    fixture: openedMenu({}, [checkbox("Grid", { defaultChecked: true }), checkbox("Rulers")]),
    assert: async (rendered) => {
      const [grid, rulers] = rows(rendered, "MenuCheckboxItem");
      expect(grid.getAttribute("role")).toBe("menuitemcheckbox");
      expect(grid.getAttribute("type")).toBe("button");
      expect(grid.getAttribute("tabindex")).toBe("-1");
      expect(grid.hasAttribute("data-checked")).toBe(true);
      expect(rulers.getAttribute("aria-checked")).toBe("false");
      expect(rulers.hasAttribute("data-checked")).toBe(false);
      grid.click();
      await showsChecked(rendered, "MenuCheckboxItem", []);
    },
  }),
  holds({
    id: "Menu.checkbox-item.controlled",
    says: "with checked given, a press asks onChange for the other state and changes nothing",
    about: "export MenuCheckboxItem",
    fixture: openedMenu({}, [checkbox("Grid", { checked: true, onChange: hears })]),
    assert: async (rendered) => {
      press(rendered, "MenuCheckboxItem", 0);
      await atRest();
      expect(checkedIn(rendered, "MenuCheckboxItem")).toEqual(["Grid"]);
      expect(heard).toEqual([false]);
    },
  }),
  holds({
    id: "Menu.checkbox-group.values",
    says: "a checkbox group checks the items whose value it holds, and a press adds a value at the end or takes it out",
    about: "export MenuCheckboxGroup",
    fixture: openedMenu({}, [
      unbuilt("MenuCheckboxGroup", { defaultValue: ["b"], onChange: hears }, [
        checkbox("a", { value: "a" }),
        checkbox("b", { value: "b" }),
      ]),
    ]),
    assert: async (rendered) => {
      expect(checkedIn(rendered, "MenuCheckboxItem")).toEqual(["b"]);
      press(rendered, "MenuCheckboxItem", 0);
      await showsChecked(rendered, "MenuCheckboxItem", ["a", "b"]);
      press(rendered, "MenuCheckboxItem", 1);
      await showsChecked(rendered, "MenuCheckboxItem", ["a"]);
      expect(heard).toEqual([["b", "a"], ["a"]]);
    },
  }),
  holds({
    id: "Menu.radio-group.value",
    says: "a radio group checks the one item whose value it holds, and a press on the checked item does not call onChange",
    about: "export MenuRadioGroup",
    fixture: openedMenu({}, [
      unbuilt("MenuRadioGroup", { defaultValue: "a", onChange: hears }, [radio("a"), radio("b")]),
    ]),
    assert: async (rendered) => {
      expect(rows(rendered, "MenuRadioItem")[0].getAttribute("role")).toBe("menuitemradio");
      expect(checkedIn(rendered, "MenuRadioItem")).toEqual(["a"]);
      press(rendered, "MenuRadioItem", 0);
      press(rendered, "MenuRadioItem", 1);
      await showsChecked(rendered, "MenuRadioItem", ["b"]);
      expect(heard).toEqual(["b"]);
    },
  }),
  holds({
    id: "Menu.radio-item.own",
    says: "a radio item's checked comes before the value of its group, and its onChange is called in place of the group's",
    about: "export MenuRadioItem",
    fixture: openedMenu({}, [
      unbuilt("MenuRadioGroup", { defaultValue: "a", onChange: () => hears("group") }, [
        radio("a", { checked: false }),
        radio("b", { onChange: hears }),
      ]),
    ]),
    assert: async (rendered) => {
      expect(checkedIn(rendered, "MenuRadioItem")).toEqual([]);
      press(rendered, "MenuRadioItem", 1);
      await atRest();
      expect(checkedIn(rendered, "MenuRadioItem")).toEqual([]);
      expect(heard).toEqual(["b"]);
    },
  }),
  holds({
    id: "Menu.check-item.stays-open",
    says: "a press on a checkbox or a radio item leaves the menu open, and closes it with closeMenuOnClick",
    about: "prop closeOnItemClick",
    fixture: openedMenu({ closeOnItemClick: true }, [
      checkbox("Grid"),
      radio("a"),
      checkbox("Rulers", { closeMenuOnClick: true }),
    ]),
    assert: async (rendered) => {
      press(rendered, "MenuCheckboxItem", 0);
      press(rendered, "MenuRadioItem", 0);
      await atRest();
      expect(menuIsShown(rendered)).toBe(true);
      press(rendered, "MenuCheckboxItem", 1);
      await soon(() => expect(menuIsShown(rendered)).toBe(false));
    },
  }),
  holds({
    id: "Menu.check-item.disabled",
    says: "a press on a checkbox or a radio item that is disabled or has data-disabled changes nothing and calls nothing",
    about: "export MenuRadioItem",
    fixture: openedMenu({}, [
      checkbox("Grid", { disabled: true, onChange: hears, onClick: () => hears("click") }),
      radio("a", { "data-disabled": true, onChange: hears }),
    ]),
    assert: async (rendered) => {
      press(rendered, "MenuCheckboxItem", 0);
      press(rendered, "MenuRadioItem", 0);
      await atRest();
      expect(heard).toEqual([]);
      expect(checkedIn(rendered, "MenuCheckboxItem")).toEqual([]);
      expect(rows(rendered, "MenuRadioItem")[0].getAttribute("aria-disabled")).toBe("true");
    },
  }),
  holds({
    id: "Menu.items.align-labels",
    says: "alignItemsLabels leaves room for the mark in the checkbox and radio items, with all in every item, and with none in checked items alone",
    about: "prop alignItemsLabels",
    fixture: openedMenu({}, [item("Plain"), checkbox("Off"), checkbox("On", { checked: true })]),
    assert: async (rendered) => {
      const rooms = () =>
        [
          ...rendered.all({ of: "MenuItem", part: "root" }),
          ...rows(rendered, "MenuCheckboxItem"),
        ].map(roomsIn);
      expect(rooms()).toEqual([0, 1, 1]);
      rendered.update({ alignItemsLabels: "all" });
      await soon(() => expect(rooms()).toEqual([1, 1, 1]));
      const starts = rendered
        .all({ of: "MenuCheckboxItem", part: "label" })
        .concat(rendered.all({ of: "MenuItem", part: "label" }))
        .map((label) => label.getBoundingClientRect().left);
      expect(new Set(starts).size).toBe(1);
      rendered.update({ alignItemsLabels: "none" });
      await soon(() => expect(rooms()).toEqual([0, 0, 1]));
    },
  }),
  holds({
    id: "Menu.items.check-icon",
    says: "a checked item shows a tick or a dot, the checkIcon of the Menu in its place, and its own before that, and an unchecked item shows none",
    about: "prop checkIcon",
    fixture: openedMenu({}, [
      checkbox("Grid", { checked: true }),
      radio("a", { checked: true }),
      checkbox("Rulers", { checked: true, checkIcon: "own" }),
      checkbox("Off"),
    ]),
    assert: async (rendered) => {
      const marks = () =>
        [...rows(rendered, "MenuCheckboxItem"), ...rows(rendered, "MenuRadioItem")].map(
          ({ firstElementChild: mark }) =>
            mark?.querySelector("svg")?.localName ?? mark?.textContent,
        );
      expect(marks()).toEqual(["svg", "own", "", "svg"]);
      rendered.update({ checkIcon: "menu" });
      await soon(() => expect(marks()).toEqual(["menu", "own", "", "menu"]));
    },
  }),
  holds({
    id: "Menu.check-item.color",
    says: "color colours the label and the mark of a checkbox item",
    about: "export MenuCheckboxItem",
    fixture: openedMenu({}, [checkbox("Grid", { checked: true, color: "rgb(0, 0, 128)" })]),
    assert: (rendered) => {
      for (const part of ["label", "indicator"]) {
        const element = rendered.at({ of: "MenuCheckboxItem", part });
        expect(computed(element, "color"), part).toBe("rgb(0, 0, 128)");
      }
    },
  }),
];
