import { expect } from "vite-plus/test";
import { computed, givesBackItsEntry, staticOf, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec } from "#/spec/format.ts";
import { menuChecks } from "#/spec/menu-checks.ts";
import { menuBehaviour } from "#/spec/menu-behaviour.ts";
import { menuMembers } from "#/spec/menu-members.ts";
import {
  menuDropdownOf,
  everyPart,
  menuIsShown,
  item,
  itemOf,
  itemsOf,
  menu,
  type MenuEntry,
  menuReference as reference,
  openedMenu,
} from "#/spec/menu-reference.ts";
import { soon } from "#/spec/popover-reference.ts";

const { salmon, olive } = testColours;
const navy = "rgb(0, 0, 128)";
const { parts } = reference;
const members = [
  "Target",
  "Dropdown",
  "Item",
  "CheckboxItem",
  "CheckboxGroup",
  "RadioItem",
  "RadioGroup",
  "Label",
  "Divider",
] as const;

const holds = (entry: Omit<MenuEntry, "status">): MenuEntry => ({ ...entry, status: "holds" });

const eachPart = (value: (part: string) => unknown) =>
  Object.fromEntries(parts.map((part) => [part, value(part)]));

const pressesOf: string[] = [];

const says = (what: string) => () => void pressesOf.push(what);

const themed = (entry: object, shown: Fixture): Fixture => ({
  ...shown,
  provider: { unbuilt: { theme: { components: { Menu: entry } } } },
});

const inTheTarget: readonly MenuEntry[] = [
  holds({
    id: "Menu.target.aria",
    says: "the target has aria-haspopup menu, aria-expanded, and data-expanded while the menu is open",
    about: "export MenuTarget",
    fixture: menu(),
    assert: async ({ root }) => {
      expect(root.getAttribute("aria-haspopup")).toBe("menu");
      expect(root.getAttribute("aria-expanded")).toBe("false");
      expect(root.hasAttribute("data-expanded")).toBe(false);
      root.click();
      await soon(() => expect(root.getAttribute("aria-expanded")).toBe("true"));
      expect(root.dataset.expanded).toBe("true");
    },
  }),
  holds({
    id: "Menu.target.context",
    says: "MenuTarget: outside a Menu it throws an error that names both",
    about: "export MenuTarget",
    fixture: unbuilt("Box", {}),
    assert: ({ exports, update }) => {
      let message = "nothing thrown";
      update({
        children: () => {
          try {
            return Reflect.apply(Object(exports["MenuTarget"]), undefined, [{}]);
          } catch (error) {
            message = String(error);
            return null;
          }
        },
      });
      expect(message).toBe("Error: Menu.Target must be rendered inside Menu.");
    },
  }),
  holds({
    id: "Menu.target.others",
    says: "a class and an attribute given to Menu.Target land on the element, and its onClick runs before the menu opens",
    about: "export MenuTarget",
    fixture: unbuilt("Menu", { withinPortal: false, onChange: says("change") }, [
      unbuilt("MenuTarget", { class: "given", "data-given": "yes", onClick: says("click") }, [
        unbuilt("Box", { component: "button" }, "Open"),
      ]),
      unbuilt("MenuDropdown", {}, [item("Apple")]),
    ]),
    assert: ({ root }) => {
      pressesOf.length = 0;
      expect(root.classList).toContain("given");
      expect(root.dataset.given).toBe("yes");
      root.click();
      expect(pressesOf).toEqual(["click", "change"]);
    },
  }),
];

const inTheDropdown: readonly MenuEntry[] = [
  holds({
    id: "Menu.dropdown.role",
    says: "the dropdown is a vertical menu that its target names, with tabindex -1",
    about: "export MenuDropdown",
    fixture: openedMenu(),
    assert: (rendered) => {
      const dropdown = menuDropdownOf(rendered);
      expect(dropdown.getAttribute("role")).toBe("menu");
      expect(dropdown.getAttribute("aria-orientation")).toBe("vertical");
      expect(dropdown.getAttribute("tabindex")).toBe("-1");
      expect(dropdown.getAttribute("aria-labelledby")).toBe(rendered.root.id);
    },
  }),
  holds({
    id: "Menu.dropdown.width",
    says: "the dropdown is 220px wide or wider, and as wide as width or its own w says, also when that is less",
    about: "prop width",
    fixture: openedMenu(),
    assert: (rendered) => {
      const width = () => computed(menuDropdownOf(rendered), "width");
      expect(width()).toBe("220px");
      rendered.update({ width: 120 });
      expect(width()).toBe("120px");
    },
  }),
  holds({
    id: "Menu.dropdown.first-focus",
    says: "the open dropdown has the focus, and with withInitialFocusPlaceholder false its first item has it",
    about: "prop withInitialFocusPlaceholder",
    fixture: menu({ menuItemTabIndex: 0 }),
    assert: async (rendered) => {
      rendered.root.click();
      await soon(() => expect(document.activeElement).toBe(menuDropdownOf(rendered)));
      rendered.root.click();
      await soon(() => expect(menuIsShown(rendered)).toBe(false));
      rendered.update({ withInitialFocusPlaceholder: false });
      rendered.root.click();
      await soon(() => expect(document.activeElement).toBe(itemOf(rendered)));
    },
  }),
  holds({
    id: "Menu.dropdown.kept",
    says: "a menu with keepMounted opens without taking the focus",
    about: "prop keepMounted",
    fixture: menu({ keepMounted: true }),
    assert: async (rendered) => {
      rendered.root.focus();
      rendered.root.click();
      await soon(() => expect(menuIsShown(rendered)).toBe(true));
      await new Promise((resolve) => setTimeout(resolve));
      expect(document.activeElement).toBe(rendered.root);
    },
  }),
];

const inAnItem: readonly MenuEntry[] = [
  holds({
    id: "Menu.item.role",
    says: "an item is a menuitem and a button with type button, whose tabindex is menuItemTabIndex, -1 unless given",
    about: "prop menuItemTabIndex",
    fixture: openedMenu(),
    assert: (rendered) => {
      const apple = itemOf(rendered);
      expect(apple.localName).toBe("button");
      expect(apple.getAttribute("role")).toBe("menuitem");
      expect(apple.getAttribute("type")).toBe("button");
      expect(apple.getAttribute("tabindex")).toBe("-1");
      rendered.update({ menuItemTabIndex: 0 });
      expect(itemOf(rendered).getAttribute("tabindex")).toBe("0");
    },
  }),
  holds({
    id: "Menu.item.link",
    says: "component makes an item a link, with no type",
    about: "export MenuItem",
    fixture: openedMenu({}, [item("Docs", { component: "a", href: "#docs" })]),
    assert: (rendered) => {
      const link = itemOf(rendered);
      expect(link.localName).toBe("a");
      expect(link.getAttribute("href")).toBe("#docs");
      expect(link.hasAttribute("type")).toBe(false);
      expect(link.getAttribute("role")).toBe("menuitem");
    },
  }),
  holds({
    id: "Menu.item.sections",
    says: "an item shows its sections around its label, and its description under it",
    about: "export MenuItem",
    fixture: openedMenu({}, [
      item("Apple", { leftSection: "L", rightSection: "R", description: "Sweet" }),
      item("Pear"),
    ]),
    assert: (rendered) => {
      const [apple, pear] = [itemOf(rendered, 0), itemOf(rendered, 1)];
      expect(apple.textContent).toBe("LAppleSweetR");
      expect([...apple.children].map((child) => (child as HTMLElement).dataset.position)).toEqual([
        "left",
        undefined,
        "right",
      ]);
      expect(pear.children).toHaveLength(1);
    },
  }),
  holds({
    id: "Menu.item.disabled",
    says: "a disabled item and one with data-disabled have aria-disabled and data-disabled, only the first is a disabled button, and a press on either calls nothing",
    about: "export MenuItem",
    fixture: openedMenu({ onChange: says("change") }, [
      item("Off", { disabled: true, onClick: says("click") }),
      item("Marked", { "data-disabled": true, onClick: says("click") }),
    ]),
    assert: (rendered) => {
      pressesOf.length = 0;
      expect(itemsOf(rendered).map((each) => each.matches(":disabled"))).toEqual([true, false]);
      for (const each of itemsOf(rendered)) {
        expect(each.getAttribute("aria-disabled")).toBe("true");
        expect(each.hasAttribute("data-disabled")).toBe(true);
        each.click();
      }
      expect(pressesOf).toEqual([]);
    },
  }),
  holds({
    id: "Menu.item.mouse-down",
    says: "a mouse that goes down on an item leaves the focus where it is, and the item's onMouseDown is called",
    about: "export MenuItem",
    fixture: openedMenu({}, [item("Apple", { onMouseDown: says("down") })]),
    assert: (rendered) => {
      pressesOf.length = 0;
      const event = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
      itemOf(rendered).dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(pressesOf).toEqual(["down"]);
    },
  }),
  holds({
    id: "Menu.item.color",
    says: "color colours the text of an item, and with variant filled the ground of the focused one",
    about: "prop variant",
    fixture: openedMenu({ menuItemTabIndex: 0 }, [item("Delete", { color: navy }), item("Copy")]),
    assert: (rendered) => {
      const remove = itemOf(rendered);
      expect(computed(remove, "color")).toBe(navy);
      expect(computed(itemOf(rendered, 1), "color")).not.toBe(navy);
      rendered.update({ variant: "filled" });
      remove.focus();
      expect(computed(remove, "background-color")).toBe(navy);
    },
  }),
];

const itself: readonly MenuEntry[] = [
  holds({
    id: "Menu.divider.role",
    says: "Menu.Divider is a separator",
    about: "export MenuDivider",
    fixture: everyPart(),
    assert: ({ at }) => {
      expect(at({ of: "MenuDivider", part: "root" }).getAttribute("role")).toBe("separator");
    },
  }),
  holds({
    id: "Menu.label.passive",
    says: "Menu.Label is text that is no item, so the arrow keys and letters pass over it",
    about: "export MenuLabel",
    fixture: everyPart(),
    assert: (rendered) => {
      const label = rendered.at({ of: "MenuLabel", part: "root" });
      expect(label.textContent).toBe("Fruit");
      expect(label.hasAttribute("role")).toBe(false);
      expect(itemsOf(rendered)).toHaveLength(1);
    },
  }),
  holds({
    id: "Menu.styles.every-part",
    says: "classes, styles and attributes of Menu reach every part it names",
    about: "every part",
    fixture: everyPart(
      {},
      {
        withOverlay: true,
        classes: eachPart((part) => `own-${part}`),
        styles: eachPart(() => ({ "outline-color": salmon })),
        attributes: eachPart((part) => ({ "data-own": part })),
      },
    ),
    assert: async ({ all, at }) => {
      await soon(() => expect(all({ part: "overlay" })).toHaveLength(1));
      for (const part of parts) {
        const element = at({ part });
        expect(element.classList, part).toContain(`own-${part}`);
        expect(computed(element, "outline-color"), part).toBe(salmon);
        expect(element.dataset.own, part).toBe(part);
      }
    },
  }),
  holds({
    id: "Menu.theme.entry",
    says: "the theme's entry gives Menu its default props, classes and styles, under those it is given",
    about: "every part",
    fixture: themed(
      {
        defaultProps: { zIndex: 20 },
        classes: { item: "theme-item" },
        styles: { item: { "outline-color": olive, "text-align": "end" } },
      },
      everyPart({}, { styles: { item: { "outline-color": salmon } } }),
    ),
    assert: (rendered) => {
      const lemon = itemOf(rendered);
      expect(computed(menuDropdownOf(rendered), "z-index")).toBe("20");
      expect(lemon.classList).toContain("theme-item");
      expect(computed(lemon, "outline-color")).toBe(salmon);
      expect(computed(lemon, "text-align")).toBe("end");
    },
  }),
  holds({
    id: "Menu.unstyled.every-part",
    says: "unstyled takes the look off the dropdown and the items",
    about: "every part",
    fixture: everyPart({}, { unstyled: true }),
    assert: (rendered) => {
      expect(computed(menuDropdownOf(rendered), "box-shadow")).toBe("none");
      expect(computed(itemOf(rendered), "border-top-left-radius")).toBe("0px");
    },
  }),
  holds({
    id: "Menu.statics.members",
    says: "each member of Menu is the exported part",
    about: "shared static classes",
    fixture: menu(),
    assert: ({ exports }) => {
      for (const name of members) {
        expect(staticOf(exports, "Menu", name), name).toBe(exports[`Menu${name}`]);
      }
    },
  }),
  holds({
    id: "Menu.statics.classes",
    says: "Menu.classes maps each part to its stable class",
    about: "shared static classes",
    fixture: menu(),
    assert: ({ exports, classOf }) => {
      expect(staticOf(exports, "Menu", "classes")).toEqual(eachPart((part) => classOf({ part })));
    },
  }),
  holds({
    id: "Menu.statics.extend-with-props",
    says: "Menu.extend gives back the entry it is given, and Menu.withProps gives a component whose unset props are the ones it fixes",
    about: "shared extend and withProps",
    fixture: { ...openedMenu({ zIndex: 3 }), withProps: { zIndex: 7, menuItemTabIndex: 0 } },
    assert: (rendered) => {
      givesBackItsEntry(rendered.exports, "Menu");
      expect(computed(menuDropdownOf(rendered), "z-index"), "its own").toBe("3");
      expect(itemOf(rendered).getAttribute("tabindex"), "a fixed one").toBe("0");
    },
  }),
  {
    id: "Menu.statics.vars-resolver",
    says: "Menu.varsResolver is a function",
    about: "shared static varsResolver",
    fixture: menu(),
    assert: ({ exports }) => {
      expect(typeof staticOf(exports, "Menu", "varsResolver"), "static varsResolver").toBe(
        "function",
      );
    },
    status: {
      until: "foundations 20",
      fails: "static varsResolver: expected 'undefined' to be 'function' // Object.is equality",
    },
  },
];

export const menuSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...itself,
    ...inTheTarget,
    ...inTheDropdown,
    ...inAnItem,
    ...menuChecks,
    ...menuBehaviour,
    ...menuMembers,
  ],
};
