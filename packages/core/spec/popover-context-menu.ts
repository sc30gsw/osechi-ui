import { expect } from "vite-plus/test";
import { unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props } from "#/spec/format.ts";
import { boxOf, dropdownOf, isShown, type PopoverEntry, shows } from "#/spec/popover-reference.ts";

const about = "export PopoverContextMenu";

const area: Props = {
  style: { position: "fixed", left: "100px", top: "100px", width: "200px", height: "200px" },
};

const menu = (props: Props = {}, ofPopover: Props = {}, ofArea: Props = {}): Fixture =>
  unbuilt("Popover", { withinPortal: false, transitionProps: { duration: 0 }, ...ofPopover }, [
    unbuilt("PopoverContextMenu", props, [unbuilt("Box", { ...area, ...ofArea }, "Area")]),
    unbuilt("PopoverDropdown", { "aria-label": "Actions" }, [
      unbuilt("Box", { style: { width: "80px", height: "40px" } }, "Content"),
    ]),
  ]);

function rightClick(on: HTMLElement, clientX = 160, clientY = 180): MouseEvent {
  const event = new MouseEvent("contextmenu", {
    bubbles: true,
    cancelable: true,
    button: 2,
    clientX,
    clientY,
  });
  on.dispatchEvent(event);
  return event;
}

export const popoverContextMenus: readonly PopoverEntry[] = [
  {
    id: "Popover.context-menu.pointer",
    says: "a right click on the element in Popover.ContextMenu opens the dropdown 8 pixels below the pointer, in place of the browser's menu",
    about,
    fixture: menu(),
    assert: async (rendered) => {
      expect(rendered.root.textContent).toBe("Area");
      expect(rightClick(rendered.root).defaultPrevented).toBe(true);
      await shows(rendered);
      const box = boxOf(dropdownOf(rendered));
      expect(box.top).toBeCloseTo(188, 0);
      expect(box.left + box.width / 2).toBeCloseTo(160, 0);
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.expanded",
    says: "the element has data-expanded while the Popover is open, and no ARIA attribute",
    about,
    fixture: menu({}, { opened: true }),
    assert: ({ root, update }) => {
      expect(root.dataset.expanded).toBe("true");
      expect(root.getAttributeNames().filter((name) => name.startsWith("aria-"))).toEqual([]);
      update({ opened: false });
      expect("expanded" in root.dataset).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.disabled",
    says: "with disabled a right click leaves the Popover closed and the browser's menu alone",
    about,
    fixture: menu({ disabled: true }),
    assert: (rendered) => {
      expect(rightClick(rendered.root).defaultPrevented).toBe(false);
      expect(isShown(rendered)).toBe(false);
      expect(rendered.root.style.userSelect).toBe("");
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.popover-disabled",
    says: "disabled on the Popover does the same",
    about,
    fixture: menu({}, { disabled: true }),
    assert: (rendered) => {
      expect(rightClick(rendered.root).defaultPrevented).toBe(false);
      expect(isShown(rendered)).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.own-handler",
    says: "an onContextMenu of the element that prevents the default keeps the Popover closed",
    about,
    fixture: menu({}, {}, { onContextMenu: (event: Event) => event.preventDefault() }),
    assert: (rendered) => {
      rightClick(rendered.root);
      expect(isShown(rendered)).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.selection",
    says: "a long press on the element selects no text",
    about,
    fixture: menu(),
    assert: ({ root }) => {
      expect(root.style.userSelect || root.style.getPropertyValue("-webkit-user-select")).toBe(
        "none",
      );
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.others",
    says: "a class and an attribute given to Popover.ContextMenu land on the element beside its own",
    about,
    fixture: menu({ class: "given", "data-given": "yes" }),
    assert: ({ root, classOf }) => {
      expect(root.classList).toContain("given");
      expect(root.classList).toContain(classOf({ of: "Box", part: "root" }));
      expect(root.dataset.given).toBe("yes");
    },
    status: "holds",
  },
  {
    id: "Popover.context-menu.unnamed",
    says: "the dropdown is not named by an element that is no target",
    about,
    fixture: menu({}, { opened: true }),
    assert: (rendered) => {
      expect(dropdownOf(rendered).hasAttribute("aria-labelledby")).toBe(false);
      expect(dropdownOf(rendered).getAttribute("aria-label")).toBe("Actions");
    },
    status: "holds",
  },
];
