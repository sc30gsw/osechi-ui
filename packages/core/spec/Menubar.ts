import { expect, vi } from "vite-plus/test";
import { computed, staticOf, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { ComponentName, ContractId, FunctionSpec, Props, Rendered } from "#/spec/format.ts";
import {
  comesTo,
  controllerIn,
  landed,
  expandedOf,
  focusedText,
  menubar,
  type MenubarEntry,
  menubarReference as reference,
  oneMenu,
  pressKey,
  tabStopsOf,
  targetsOf,
} from "#/spec/menubar-reference.ts";
import { soon } from "#/spec/popover-reference.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { memberSuite, onMember, outsideItsRoot, rootPromises } from "#/spec/system-props.ts";

const { salmon } = testColours;
const members = ["Menu", "Target", "Dropdown"] as const;
const onOpenChange = vi.fn();

const holds = (entry: Omit<MenubarEntry, "status">): MenubarEntry => ({
  ...entry,
  assert: async (rendered) => {
    onOpenChange.mockClear();
    await entry.assert(rendered);
  },
  status: "holds",
});

const click = (rendered: Rendered, index: number) => {
  targetsOf(rendered)[index].focus();
  targetsOf(rendered)[index].click();
  landed();
};

const openIs = (rendered: Rendered, index: number) =>
  soon(() => expect(expandedOf(rendered), "the open menu").toBe(index));

const focusIsOn = (text: string) => soon(() => expect(focusedText(), "the focus").toBe(text));

const asked = () => onOpenChange.mock.calls.map(([index]) => index);

const dropdownOf = ({ all }: Rendered, index: number) =>
  all({ of: "MenubarDropdown", part: "root" })[index];

const inTheProps: readonly MenubarEntry[] = [
  holds({
    id: "Menubar.open-index.controlled",
    says: "openIndex alone decides which menu is open, and a press asks onOpenChange",
    about: "prop openIndex",
    fixture: menubar({ openIndex: null, onOpenChange }),
    assert: async (rendered) => {
      click(rendered, 0);
      expect(asked()).toEqual([0]);
      expect(expandedOf(rendered)).toBe(-1);
      rendered.update({ openIndex: 1 });
      await openIs(rendered, 1);
      expect(tabStopsOf(rendered)).toEqual([1]);
      click(rendered, 1);
      expect(asked()).toEqual([0, null]);
      expect(expandedOf(rendered)).toBe(1);
    },
  }),
  holds({
    id: "Menubar.default-open-index.start",
    says: "defaultOpenIndex opens that menu at the start, and the user closes it",
    about: "prop defaultOpenIndex",
    fixture: menubar({ defaultOpenIndex: 2 }),
    assert: async (rendered) => {
      await openIs(rendered, 2);
      click(rendered, 2);
      await openIs(rendered, -1);
    },
  }),
  holds({
    id: "Menubar.on-open-change.each-change",
    says: "onOpenChange is told the place of the menu that opens and null when it closes, once each",
    about: "prop onOpenChange",
    fixture: menubar({ onOpenChange }),
    assert: (rendered) => {
      click(rendered, 1);
      comesTo(targetsOf(rendered)[1]);
      comesTo(targetsOf(rendered)[2]);
      landed();
      click(rendered, 2);
      expect(asked()).toEqual([1, 2, null]);
    },
  }),
  holds({
    id: "Menubar.trigger.click",
    says: "the pointer opens no menu while none is open, and after a press it opens the one it comes to",
    about: "prop trigger",
    fixture: menubar(),
    assert: async (rendered) => {
      comesTo(targetsOf(rendered)[1]);
      landed();
      expect(expandedOf(rendered)).toBe(-1);
      click(rendered, 0);
      comesTo(targetsOf(rendered)[1]);
      await openIs(rendered, 1);
      await focusIsOn("Edit");
    },
  }),
  holds({
    id: "Menubar.trigger.hover",
    says: "with trigger hover the pointer opens a menu and takes no focus, and the next press keeps it open",
    about: "prop trigger",
    fixture: menubar({ trigger: "hover" }),
    assert: async (rendered) => {
      comesTo(targetsOf(rendered)[1]);
      await openIs(rendered, 1);
      expect(rendered.root.contains(document.activeElement)).toBe(false);
      click(rendered, 1);
      expect(expandedOf(rendered), "after one press").toBe(1);
      click(rendered, 1);
      expect(expandedOf(rendered), "after the next").toBe(-1);
    },
  }),
  holds({
    id: "Menubar.loop.ends",
    says: "the arrow keys go round the targets, and with loop false they stop at the ends",
    about: "prop loop",
    fixture: menubar(),
    assert: async (rendered) => {
      targetsOf(rendered)[0].focus();
      pressKey("ArrowLeft");
      await focusIsOn("View");
      rendered.update({ loop: false });
      pressKey("ArrowRight");
      landed();
      expect(focusedText()).toBe("View");
      pressKey("ArrowLeft");
      await focusIsOn("Edit");
    },
  }),
  holds({
    id: "Menubar.position.every-menu",
    says: "position places every menu, bottom-start unless given, and the position of a Menubar.Menu comes first",
    about: "prop position",
    fixture: menubar(
      { defaultOpenIndex: 0, style: { margin: "12rem" } },
      {},
      { menu: { position: "top" } },
    ),
    assert: async (rendered) => {
      const placed = (index: number, position: string) =>
        soon(() => expect(dropdownOf(rendered, index).dataset.position).toBe(position));
      await openIs(rendered, 0);
      await placed(0, "bottom-start");
      rendered.update({ position: "right-start" });
      await placed(0, "right-start");
      click(rendered, 1);
      await openIs(rendered, 1);
      await soon(() =>
        expect(
          rendered
            .all({ of: "MenubarDropdown", part: "root" })
            .some(({ dataset }) => dataset.position === "top"),
        ).toBe(true),
      );
    },
  }),
];

const outsideTheBar: readonly MenubarEntry[] = [
  holds({
    id: "Menubar.controller.holds-the-state",
    says: "with a controller the Menubar shows its open menu and reads none of the props that createMenubar takes",
    about: "prop controller",
    fixture: menubar({ openIndex: null, loop: false, onOpenChange }),
    assert: async (rendered) => {
      const bar = controllerIn(rendered);
      rendered.update({ controller: bar });
      await openIs(rendered, -1);
      bar.openMenu(2);
      await openIs(rendered, 2);
      targetsOf(rendered)[2].focus();
      pressKey("ArrowRight");
      await focusIsOn("File");
      await openIs(rendered, 0);
      expect(onOpenChange).not.toHaveBeenCalled();
    },
  }),
  holds({
    id: "Menubar.children.in-order",
    says: "the menus stand in the order of the children, and a place counts them in that order",
    about: "prop children",
    fixture: menubar({ defaultOpenIndex: 1 }),
    assert: async (rendered) => {
      expect(targetsOf(rendered).map(({ textContent }) => textContent)).toEqual([
        "File",
        "Edit",
        "View",
      ]);
      await openIs(rendered, 1);
    },
  }),
];

const inTheParts: readonly MenubarEntry[] = [
  holds({
    id: "Menubar.root.role",
    says: "the root is a horizontal menubar with data-menubar, and its targets stand in a row",
    about: "part root",
    fixture: menubar(),
    assert: ({ root }) => {
      expect(root.getAttribute("role")).toBe("menubar");
      expect(root.getAttribute("aria-orientation")).toBe("horizontal");
      expect(root.hasAttribute("data-menubar")).toBe(true);
      expect(computed(root, "display")).toBe("flex");
      expect(computed(root, "align-items")).toBe("center");
    },
  }),
  holds({
    id: "Menubar.target.aria",
    says: "a target is a button and a menuitem with aria-haspopup menu, and says with aria-expanded and data-expanded that its menu is open",
    about: "export MenubarTarget",
    fixture: menubar(),
    assert: async (rendered) => {
      const [file] = targetsOf(rendered);
      expect(file.localName).toBe("button");
      expect(file.getAttribute("type")).toBe("button");
      expect(file.getAttribute("role")).toBe("menuitem");
      expect(file.getAttribute("aria-haspopup")).toBe("menu");
      expect(file.getAttribute("aria-expanded")).toBe("false");
      expect(file.hasAttribute("data-expanded")).toBe(false);
      click(rendered, 0);
      await openIs(rendered, 0);
      expect(file.hasAttribute("data-expanded")).toBe(true);
      await soon(() =>
        expect(dropdownOf(rendered, 0).getAttribute("aria-labelledby")).toBe(file.id),
      );
    },
  }),
  holds({
    id: "Menubar.target.one-tab-stop",
    says: "Tab reaches one target: the first at the start, and then the one that had the focus last",
    about: "export MenubarTarget",
    fixture: menubar(),
    assert: async (rendered) => {
      await soon(() => expect(tabStopsOf(rendered)).toEqual([0]));
      targetsOf(rendered)[0].focus();
      pressKey("End");
      await soon(() => expect(tabStopsOf(rendered)).toEqual([2]));
    },
  }),
  holds({
    id: "Menubar.target.disabled",
    says: "a target with disabled and one with data-disabled are aria-disabled, the keys pass over them, and neither a press nor the pointer opens them",
    about: "export MenubarTarget",
    fixture: menubar({}, { target: { disabled: true } }, { target: { "data-disabled": true } }),
    assert: async (rendered) => {
      const [file, edit, view] = targetsOf(rendered);
      await soon(() => expect(tabStopsOf(rendered)).toEqual([2]));
      expect([file, edit].map((each) => each.matches(":disabled"))).toEqual([true, false]);
      for (const each of [file, edit]) {
        expect(each.getAttribute("aria-disabled")).toBe("true");
        expect(each.hasAttribute("data-disabled")).toBe(true);
        each.click();
        landed();
        expect(expandedOf(rendered)).toBe(-1);
      }
      view.focus();
      pressKey("ArrowRight");
      await focusIsOn("View");
      click(rendered, 2);
      comesTo(edit);
      landed();
      expect(expandedOf(rendered)).toBe(2);
    },
  }),
  holds({
    id: "Menubar.target.handlers",
    says: "the handlers given to a target run, and a key whose handler prevents the default does nothing else",
    about: "export MenubarTarget",
    fixture: menubar(
      {},
      {
        target: {
          onClick: onOpenChange,
          onMouseEnter: onOpenChange,
          onMouseLeave: onOpenChange,
          onFocus: onOpenChange,
          onKeyDown: (event: Event) => event.preventDefault(),
        },
      },
    ),
    assert: (rendered) => {
      const [file] = targetsOf(rendered);
      click(rendered, 0);
      for (const type of ["mouseenter", "mouseleave"]) file.dispatchEvent(new MouseEvent(type));
      expect(onOpenChange).toHaveBeenCalledTimes(4);
      pressKey("Escape");
      landed();
      expect(expandedOf(rendered)).toBe(0);
    },
  }),
  holds({
    id: "Menubar.dropdown.keys",
    says: "ArrowDown opens a menu at its first item, the arrow keys to the side open the next one at its first item, and Escape goes back to the target",
    about: "export MenubarDropdown",
    fixture: menubar(),
    assert: async (rendered) => {
      targetsOf(rendered)[0].focus();
      expect(pressKey("ArrowDown").defaultPrevented).toBe(true);
      await focusIsOn("File one");
      pressKey("ArrowRight");
      await focusIsOn("Edit one");
      await openIs(rendered, 1);
      pressKey("Escape");
      await focusIsOn("Edit");
      await openIs(rendered, -1);
    },
  }),
  holds({
    id: "Menubar.dropdown.text-field",
    says: "the arrow keys in a text field of a menu stay in the field",
    about: "export MenubarDropdown",
    fixture: menubar({ defaultOpenIndex: 0 }, { dropdown: { children: undefined } }),
    assert: async (rendered) => {
      await openIs(rendered, 0);
      const field = document.createElement("input");
      dropdownOf(rendered, 0).append(field);
      field.focus();
      expect(pressKey("ArrowRight").defaultPrevented).toBe(false);
      landed();
      expect(expandedOf(rendered)).toBe(0);
    },
  }),
  holds({
    id: "Menubar.menu.props",
    says: "a Menubar.Menu takes the props of a Menu, and its items have tabindex -1 unless given",
    about: "export MenubarMenu",
    fixture: menubar({ defaultOpenIndex: 0 }, { menu: { width: 300, menuItemTabIndex: 0 } }),
    assert: async (rendered) => {
      await openIs(rendered, 0);
      await soon(() => expect(computed(dropdownOf(rendered, 0), "width")).toBe("300px"));
      expect(rendered.all({ of: "MenuItem", part: "root" })[0].tabIndex).toBe(0);
      click(rendered, 1);
      await openIs(rendered, 1);
      await soon(() =>
        expect(
          rendered.all({ of: "MenuItem", part: "root" }).some(({ tabIndex }) => tabIndex === -1),
        ).toBe(true),
      );
    },
  }),
  holds({
    id: "Menubar.parts.reach",
    says: "the classes, styles and attributes of Menubar reach its root and every target",
    about: "every part",
    fixture: menubar({
      classes: { target: "own-target" },
      styles: { target: { "outline-color": salmon } },
      attributes: { target: { "data-own": "target" } },
    }),
    assert: (rendered) => {
      for (const target of targetsOf(rendered)) {
        expect(target.classList).toContain("own-target");
        expect(computed(target, "outline-color")).toBe(salmon);
        expect(target.dataset.own).toBe("target");
      }
    },
  }),
  holds({
    id: "Menubar.unstyled.every-part",
    says: "unstyled takes the look off the root, the targets and the menus",
    about: "every part",
    fixture: menubar({ unstyled: true, defaultOpenIndex: 0 }),
    assert: async (rendered) => {
      await openIs(rendered, 0);
      expect(computed(rendered.root, "display")).toBe("block");
      expect(computed(targetsOf(rendered)[0], "border-top-left-radius")).toBe("0px");
      await soon(() => expect(computed(dropdownOf(rendered, 0), "box-shadow")).toBe("none"));
    },
  }),
  holds({
    id: "Menubar.statics.members",
    says: "each member of Menubar is the exported part",
    about: "shared static classes",
    fixture: menubar(),
    assert: ({ exports }) => {
      for (const name of members) {
        expect(staticOf(exports, "Menubar", name), name).toBe(exports[`Menubar${name}`]);
      }
    },
  }),
  holds({
    id: "Menubar.accessibility.axe",
    says: "a Menubar with an open menu and a disabled target has no accessibility violation",
    about: "every part",
    fixture: menubar({ defaultOpenIndex: 0 }, {}, { target: { disabled: true } }),
    assert: async (rendered) => {
      await openIs(rendered, 0);
      expect(await rendered.axe()).toEqual([]);
    },
  }),
];

const membersAsWritten: readonly ComponentName[] = [
  "MenubarMenu",
  "MenubarTarget",
  "MenubarDropdown",
];

const targetId = (area: string) => `Menubar.target-${area}` as ContractId;

const { "mod over the component's data attributes": _sdkWrites, ...targetStatuses } =
  layoutStatuses;

const inTheTarget = memberSuite({
  component: "MenubarTarget",
  id: targetId,
  reference: {
    props: [],
    parts: ["root"],
    variables: [],
    exports: [],
    polymorphic: false,
    stateFromTheSdk: true,
  },
  fixture: (props: Props) => oneMenu(props),
  statuses: { ...targetStatuses, "static classes": "holds" },
}).map((entry) => onMember("MenubarTarget", membersAsWritten, entry));

const outside = (name: ComponentName, part: string, root: string) =>
  outsideItsRoot(
    name,
    `Menubar.${name.slice("Menubar".length)}`,
    root,
    `Menubar.${part}.context` as ContractId,
  );

export const menubarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Menubar",
      reference,
      fixture: (props: Props) => menubar(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Menubar", (props) => menubar(props)),
    ...inTheProps,
    ...outsideTheBar,
    ...inTheParts,
    ...inTheTarget,
    outside("MenubarMenu", "menu", "Menubar"),
    outside("MenubarTarget", "target", "Menubar"),
    outside("MenubarDropdown", "dropdown", "Menubar"),
    holds({
      id: "Menubar.controller.a-copy",
      says: "a Menubar refuses a copy of the controller and says what to give it",
      about: "prop controller",
      fixture: menubar(),
      assert: (rendered) => {
        const controller = { ...controllerIn(rendered) };
        expect(() =>
          rendered.inside(() =>
            Reflect.apply(Object(rendered.exports["Menubar"]), undefined, [{ controller }]),
          ),
        ).toThrow("Give Menubar the controller that createMenubar returned, not a copy of it.");
      },
    }),
    holds({
      id: "Menubar.target.outside-a-menu",
      says: "MenubarTarget: outside a Menubar.Menu it throws an error that names both",
      about: "export MenubarTarget",
      fixture: unbuilt("Box", {}),
      assert: ({ exports, update }) => {
        let message = "nothing thrown";
        update({
          children: () => {
            try {
              return Reflect.apply(Object(exports["Menubar"]), undefined, [
                {
                  get children() {
                    try {
                      return Reflect.apply(Object(exports["MenubarTarget"]), undefined, [{}]);
                    } catch (error) {
                      message = String(error);
                      return null;
                    }
                  },
                },
              ]);
            } catch (error) {
              message = String(error);
              return null;
            }
          },
        });
        expect(message).toBe("Error: Menubar.Target must be rendered inside Menubar.Menu.");
      },
    }),
  ],
};
