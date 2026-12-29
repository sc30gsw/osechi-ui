import { expect } from "vite-plus/test";
import { atRest, computed } from "#/spec/fixtures.ts";
import type { Rendered } from "#/spec/format.ts";
import {
  item,
  itemOf,
  menu,
  menuDropdownOf,
  type MenuEntry,
  menuIsShown,
  openedMenu,
} from "#/spec/menu-reference.ts";
import { escape } from "#/spec/modal-actions.ts";
import { soon } from "#/spec/popover-reference.ts";

const heard: string[] = [];

const listeners = {
  onChange: (next: unknown) => void heard.push(`change ${String(next)}`),
  onOpen: () => void heard.push("open"),
  onClose: () => void heard.push("close"),
  onDismiss: () => void heard.push("dismiss"),
};

const held = (entry: Omit<MenuEntry, "status">): MenuEntry => ({
  ...entry,
  assert: async (rendered) => {
    heard.length = 0;
    await entry.assert(rendered);
  },
  status: "holds",
});

const shows = (rendered: Rendered, is = true) =>
  soon(() => expect(menuIsShown(rendered), "the dropdown is shown").toBe(is));

const stays = async (rendered: Rendered, is: boolean) => {
  await atRest();
  expect(menuIsShown(rendered), "the dropdown is shown").toBe(is);
};

const pressesOutside = (type = "mousedown") =>
  void document.documentElement.dispatchEvent(new Event(type, { bubbles: true, composed: true }));

const pointer = (type: "mouseenter" | "mouseleave", on: Element) =>
  void on.dispatchEvent(new MouseEvent(type));

const presses = (key: string) =>
  void document.activeElement?.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );

const longWait = 60_000;

const states: readonly MenuEntry[] = [
  held({
    id: "Menu.state.controlled",
    says: "with opened given, a press on the target asks onChange and changes nothing, and opened alone decides",
    about: "prop opened",
    fixture: menu({ opened: false, onChange: listeners.onChange }),
    assert: async (rendered) => {
      rendered.root.click();
      await stays(rendered, false);
      expect(heard).toEqual(["change true"]);
      rendered.update({ opened: true });
      await shows(rendered);
      expect(heard).toEqual(["change true"]);
    },
  }),
  held({
    id: "Menu.state.default-opened",
    says: "defaultOpened opens the menu at first, and a press on the target closes it",
    about: "prop defaultOpened",
    fixture: menu({ defaultOpened: true }),
    assert: async (rendered) => {
      await shows(rendered);
      rendered.root.click();
      await shows(rendered, false);
    },
  }),
  held({
    id: "Menu.state.on-change",
    says: "onChange is called with true, then with false, once each, as the target is pressed twice",
    about: "prop onChange",
    fixture: menu({ onChange: listeners.onChange }),
    assert: async (rendered) => {
      rendered.root.click();
      await shows(rendered);
      rendered.root.click();
      await shows(rendered, false);
      expect(heard).toEqual(["change true", "change false"]);
    },
  }),
  held({
    id: "Menu.state.on-open",
    says: "onOpen is called once as the menu opens, after onChange, and not when it mounts",
    about: "prop onOpen",
    fixture: menu({ onChange: listeners.onChange, onOpen: listeners.onOpen }),
    assert: async (rendered) => {
      await atRest();
      expect(heard, "at the mount").toEqual([]);
      rendered.root.click();
      await shows(rendered);
      expect(heard).toEqual(["change true", "open"]);
    },
  }),
  held({
    id: "Menu.state.on-close",
    says: "onClose is called once as a press on an item closes the menu, and not as the app closes it",
    about: "prop onClose",
    fixture: openedMenu({ onClose: listeners.onClose }),
    assert: async (rendered) => {
      await shows(rendered);
      itemOf(rendered).click();
      await shows(rendered, false);
      expect(heard).toEqual(["close"]);
      rendered.update({ opened: true });
      await shows(rendered);
      rendered.update({ opened: false });
      await shows(rendered, false);
      expect(heard, "by the app").toEqual(["close"]);
    },
  }),
  held({
    id: "Menu.state.on-dismiss",
    says: "onDismiss is called once for a press outside, and not for a press on an item",
    about: "prop onDismiss",
    fixture: openedMenu({ onDismiss: listeners.onDismiss }),
    assert: async (rendered) => {
      await shows(rendered);
      itemOf(rendered).click();
      await shows(rendered, false);
      expect(heard, "an item").toEqual([]);
      rendered.root.click();
      await shows(rendered);
      pressesOutside();
      await shows(rendered, false);
      expect(heard).toEqual(["dismiss"]);
    },
  }),
  held({
    id: "Menu.state.disabled",
    says: "a press on the target of a disabled menu opens nothing and asks nothing",
    about: "prop disabled",
    fixture: menu({ disabled: true, ...listeners }),
    assert: async (rendered) => {
      rendered.root.click();
      await stays(rendered, false);
      expect(heard).toEqual([]);
    },
  }),
];

const hovers: readonly MenuEntry[] = [
  held({
    id: "Menu.trigger.hover",
    says: "with trigger hover the pointer opens the menu and a press does not, and with click-hover a press keeps it open once the pointer leaves the target",
    about: "prop trigger",
    fixture: menu({ trigger: "hover", closeDelay: 0 }),
    assert: async (rendered) => {
      const { root } = rendered;
      root.click();
      await stays(rendered, false);
      pointer("mouseenter", root);
      await shows(rendered);
      pointer("mouseleave", root);
      await shows(rendered, false);
      rendered.update({ trigger: "click-hover" });
      pointer("mouseenter", root);
      await shows(rendered);
      root.click();
      pointer("mouseleave", root);
      await stays(rendered, true);
    },
  }),
  held({
    id: "Menu.trigger.open-delay",
    says: "openDelay is how long the pointer waits on the target before the menu opens, 0 unless given",
    about: "prop openDelay",
    fixture: menu({ trigger: "hover", openDelay: longWait, closeDelay: 0 }),
    assert: async (rendered) => {
      pointer("mouseenter", rendered.root);
      await stays(rendered, false);
      pointer("mouseleave", rendered.root);
      rendered.update({ openDelay: undefined });
      pointer("mouseenter", rendered.root);
      await shows(rendered);
    },
  }),
  held({
    id: "Menu.trigger.close-delay",
    says: "closeDelay is how long the menu stays once the pointer has left",
    about: "prop closeDelay",
    fixture: menu({ trigger: "hover", closeDelay: longWait }),
    assert: async (rendered) => {
      pointer("mouseenter", rendered.root);
      await shows(rendered);
      pointer("mouseleave", rendered.root);
      await stays(rendered, true);
      rendered.update({ closeDelay: 0 });
      pointer("mouseenter", menuDropdownOf(rendered));
      pointer("mouseleave", menuDropdownOf(rendered));
      await shows(rendered, false);
    },
  }),
];

const closings: readonly MenuEntry[] = [
  held({
    id: "Menu.close.item",
    says: "closeOnItemClick={false} keeps the menu open under a press on an item, but for one whose closeMenuOnClick is true",
    about: "prop closeOnItemClick",
    fixture: openedMenu({ closeOnItemClick: false }, [
      item("Apple"),
      item("Pear", { closeMenuOnClick: true }),
    ]),
    assert: async (rendered) => {
      await shows(rendered);
      itemOf(rendered, 0).click();
      await stays(rendered, true);
      itemOf(rendered, 1).click();
      await shows(rendered, false);
    },
  }),
  held({
    id: "Menu.close.outside",
    says: "a press outside closes the menu, unless closeOnClickOutside is false",
    about: "prop closeOnClickOutside",
    fixture: openedMenu({ closeOnClickOutside: false }),
    assert: async (rendered) => {
      await shows(rendered);
      pressesOutside();
      await stays(rendered, true);
      rendered.update({ closeOnClickOutside: true });
      pressesOutside();
      await shows(rendered, false);
    },
  }),
  held({
    id: "Menu.close.outside-events",
    says: "a key that goes down outside closes the menu, unless clickOutsideEvents lists other events",
    about: "prop clickOutsideEvents",
    fixture: openedMenu({ clickOutsideEvents: ["mousedown"] }),
    assert: async (rendered) => {
      await shows(rendered);
      pressesOutside("keydown");
      await stays(rendered, true);
      rendered.update({ clickOutsideEvents: undefined });
      pressesOutside("keydown");
      await shows(rendered, false);
    },
  }),
  held({
    id: "Menu.close.escape",
    says: "Escape in the dropdown closes the menu, unless closeOnEscape is false",
    about: "prop closeOnEscape",
    fixture: openedMenu({ closeOnEscape: false }),
    assert: async (rendered) => {
      await shows(rendered);
      escape(menuDropdownOf(rendered));
      await stays(rendered, true);
      rendered.update({ closeOnEscape: true });
      escape(menuDropdownOf(rendered));
      await shows(rendered, false);
    },
  }),
];

const focus: readonly MenuEntry[] = [
  held({
    id: "Menu.focus.loop",
    says: "ArrowDown goes from the last item to the first, and with loop={false} it stays on the last",
    about: "prop loop",
    fixture: openedMenu({}, [item("Apple"), item("Off", { disabled: true }), item("Pear")]),
    assert: async (rendered) => {
      await shows(rendered);
      const [apple, pear] = [itemOf(rendered, 0), itemOf(rendered, 2)];
      apple.focus();
      presses("ArrowDown");
      expect(document.activeElement, "past the disabled one").toBe(pear);
      presses("ArrowDown");
      expect(document.activeElement, "round").toBe(apple);
      rendered.update({ loop: false });
      pear.focus();
      presses("ArrowDown");
      expect(document.activeElement, "at the end").toBe(pear);
    },
  }),
  held({
    id: "Menu.focus.trap",
    says: "with trapFocus={false} the focus stays on the target as the menu opens",
    about: "prop trapFocus",
    fixture: menu({ trapFocus: false }),
    assert: async (rendered) => {
      rendered.root.focus();
      rendered.root.click();
      await shows(rendered);
      await atRest();
      expect(document.activeElement).toBe(rendered.root);
    },
  }),
  held({
    id: "Menu.focus.return",
    says: "a press on an item gives the focus back to the target, unless returnFocus is false",
    about: "prop returnFocus",
    fixture: menu(),
    assert: async (rendered) => {
      const picks = async () => {
        rendered.root.focus();
        rendered.root.click();
        await soon(() => expect(document.activeElement).toBe(menuDropdownOf(rendered)));
        itemOf(rendered).focus();
        itemOf(rendered).click();
        await shows(rendered, false);
        await atRest();
      };
      await picks();
      expect(document.activeElement, "given back").toBe(rendered.root);
      rendered.update({ returnFocus: false });
      await picks();
      expect(document.activeElement, "not given back").not.toBe(rendered.root);
    },
  }),
];

const looked: readonly MenuEntry[] = [
  held({
    id: "Menu.look.position",
    says: "position is the side of the target the dropdown opens at, bottom unless given",
    about: "prop position",
    fixture: openedMenu({ middlewares: { flip: false, shift: false } }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(menuDropdownOf(rendered).dataset.position).toBe("bottom");
      rendered.update({ position: "right-start" });
      await soon(() => expect(menuDropdownOf(rendered).dataset.position).toBe("right-start"));
    },
  }),
  held({
    id: "Menu.look.radius",
    says: "radius rounds the dropdown in place of its own 22px",
    about: "prop radius",
    fixture: openedMenu(),
    assert: (rendered) => {
      const read = () => computed(menuDropdownOf(rendered), "border-top-left-radius");
      expect(read()).toBe("22px");
      rendered.update({ radius: "sm" });
      expect(read()).toBe("4px");
    },
  }),
  held({
    id: "Menu.look.shadow",
    says: "shadow is the dropdown's shadow",
    about: "prop shadow",
    fixture: openedMenu({ shadow: "rgb(1, 2, 3) 1px 2px 3px 0px" }),
    assert: (rendered) => {
      expect(computed(menuDropdownOf(rendered), "box-shadow")).toBe("rgb(1, 2, 3) 1px 2px 3px 0px");
    },
  }),
  held({
    id: "Menu.look.z-index",
    says: "zIndex is the dropdown's z-index, 300 unless given",
    about: "prop zIndex",
    fixture: openedMenu(),
    assert: (rendered) => {
      expect(computed(menuDropdownOf(rendered), "z-index")).toBe("300");
      rendered.update({ zIndex: 20 });
      expect(computed(menuDropdownOf(rendered), "z-index")).toBe("20");
    },
  }),
  held({
    id: "Menu.look.arrow",
    says: "withArrow draws an arrow, and there is none without it",
    about: "prop withArrow",
    fixture: openedMenu(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(rendered.all({ part: "arrow" })).toHaveLength(0);
      rendered.update({ withArrow: true });
      await soon(() => expect(rendered.all({ part: "arrow" })).toHaveLength(1));
    },
  }),
  held({
    id: "Menu.look.overlay",
    says: "withOverlay draws an overlay under the open menu, and there is none without it",
    about: "prop withOverlay",
    fixture: openedMenu(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(rendered.all({ part: "overlay" })).toHaveLength(0);
      rendered.update({ withOverlay: true });
      await soon(() => expect(rendered.all({ part: "overlay" })).toHaveLength(1));
    },
  }),
  held({
    id: "Menu.look.overlay-props",
    says: "the overlay takes the look of overlayProps",
    about: "prop overlayProps",
    fixture: openedMenu({ withOverlay: true, overlayProps: { blur: 3 } }),
    assert: async (rendered) => {
      await soon(() => expect(rendered.all({ part: "overlay" })).toHaveLength(1));
      expect(computed(rendered.at({ part: "overlay" }), "backdrop-filter")).toBe("blur(3px)");
    },
  }),
];

const placed: readonly MenuEntry[] = [
  held({
    id: "Menu.place.portal",
    says: "the dropdown is drawn in the shared portal node unless withinPortal is false",
    about: "prop withinPortal",
    fixture: openedMenu({ withinPortal: undefined }),
    assert: async (rendered) => {
      await shows(rendered);
      const portal = menuDropdownOf(rendered).closest("[data-osechi-shared-portal-node]");
      expect(portal).not.toBe(null);
    },
  }),
  held({
    id: "Menu.place.id",
    says: "id is the target's id, and the dropdown's is the same with -dropdown",
    about: "prop id",
    fixture: openedMenu({ id: "edit" }),
    assert: (rendered) => {
      expect(rendered.root.id).toBe("edit");
      expect(menuDropdownOf(rendered).id).toBe("edit-dropdown");
    },
  }),
  held({
    id: "Menu.place.without-roles",
    says: "withRoles={false} leaves no ARIA attribute on the target",
    about: "prop withRoles",
    fixture: openedMenu({ withRoles: false }),
    assert: async ({ root }) => {
      await soon(() =>
        expect(root.getAttributeNames().filter((name) => name.startsWith("aria-"))).toEqual([]),
      );
    },
  }),
  held({
    id: "Menu.place.children",
    says: "axe finds nothing on an open menu of items",
    about: "prop children",
    fixture: openedMenu({}, [item("Apple"), item("Pear")]),
    assert: async (rendered) => {
      await shows(rendered);
      expect(await rendered.axe()).toEqual([]);
    },
  }),
];

export const menuBehaviour: readonly MenuEntry[] = [
  ...states,
  ...hovers,
  ...closings,
  ...focus,
  ...looked,
  ...placed,
];
