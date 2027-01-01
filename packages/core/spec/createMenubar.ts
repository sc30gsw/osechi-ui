import { createSignal, flush } from "solid-js";
import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import { focusedText, menubar, tabStopsOf } from "#/spec/menubar-reference.ts";
import { soon } from "#/spec/popover-reference.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createMenubar"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

function holding(
  { exports, inside }: Rendered,
  options: Library.MenubarOptions = {},
): { bar: Library.MenubarController; told: () => unknown[] } {
  const { createMenubar } = exports as unknown as typeof Library;
  const told: unknown[] = [];
  const bar = inside(() =>
    createMenubar({ onOpenChange: (index) => void told.push(index), ...options }),
  );
  flush();
  return { bar, told: () => told.splice(0) };
}

function given(rendered: Rendered, options: Library.MenubarOptions = {}) {
  const held = holding(rendered, options);
  rendered.update({ controller: held.bar });
  return held;
}

const twoOn = menubar({}, {}, { target: { disabled: true } });

export const createMenubarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createMenubar.options.defaults",
      says: "with no options no menu is open, the first is the one that Tab reaches, loop is on, and it knows no menu before a Menubar shows it",
      about: "export createMenubar",
      fixture: target,
      assert: (rendered) => {
        const { bar } = holding(rendered);
        expect(bar.openIndex(), "openIndex").toBeNull();
        expect(bar.activeIndex(), "activeIndex").toBe(0);
        expect(bar.loop(), "loop").toBe(true);
        expect(bar.getMenuCount(), "getMenuCount").toBe(0);
        expect(bar.getEnabledIndexes(), "getEnabledIndexes").toEqual([]);
        expect(bar.getOpenSource(), "getOpenSource").toBeNull();
        expect(holding(rendered, { defaultOpenIndex: 1 }).bar.openIndex(), "the default").toBe(1);
      },
      status: "holds",
    },
    {
      id: "createMenubar.commands.open",
      says: "the commands of one handler build on each other, the getters tell the result at once, and one that changes nothing tells nothing",
      about: "export createMenubar",
      fixture: target,
      assert: (rendered) => {
        const { bar, told } = holding(rendered);
        bar.closeMenu();
        expect(told(), "closed already").toEqual([]);
        bar.openMenu(1);
        bar.openMenu(1);
        expect([bar.getOpenIndex(), bar.getActiveIndex(), bar.getOpenSource()]).toEqual([
          1,
          1,
          "click",
        ]);
        bar.toggleMenu(1);
        expect([bar.getOpenIndex(), bar.getActiveIndex(), bar.getOpenSource()]).toEqual([
          null,
          1,
          null,
        ]);
        bar.toggleMenu(2, "hover");
        expect(bar.getOpenSource()).toBe("hover");
        bar.setOpenIndex(0);
        flush();
        expect([bar.openIndex(), bar.activeIndex(), bar.isMenuOpen(0)]).toEqual([0, 0, true]);
        bar.setOpenIndex(null);
        expect(told()).toEqual([1, null, 2, 0, null]);
      },
      status: "holds",
    },
    {
      id: "createMenubar.commands.focus",
      says: "the commands that focus pass over a disabled menu, follow loop, and take the open menu along, and focusMenuItem focuses an item of it",
      about: "export createMenubar",
      fixture: twoOn,
      assert: async (rendered) => {
        const [loop, setLoop] = createSignal<boolean | undefined>(undefined);
        const { bar } = given(rendered, { loop });
        await soon(() => expect(bar.getEnabledIndexes()).toEqual([0, 2]));
        expect(bar.getMenuCount()).toBe(3);
        bar.focusNextMenu();
        expect(focusedText(), "next").toBe("View");
        bar.focusNextMenu();
        expect(focusedText(), "round").toBe("File");
        setLoop(false);
        flush();
        bar.focusPreviousMenu();
        expect(focusedText(), "the end").toBe("File");
        bar.focusLastMenu();
        expect(focusedText(), "last").toBe("View");
        bar.openMenu(2);
        bar.focusFirstMenu();
        expect([focusedText(), bar.getOpenIndex()], "first").toEqual(["File", 0]);
        bar.focusMenuItem(0, "last");
        await soon(() => expect(focusedText()).toBe("File two"));
        bar.focusMenuItem(0);
        await soon(() => expect(focusedText()).toBe("File one"));
        bar.focusMenu(2);
        expect([focusedText(), bar.getOpenIndex()], "focusMenu").toEqual(["View", 2]);
      },
      status: "holds",
    },
    {
      id: "createMenubar.active.without-focus",
      says: "setActiveIndex moves the stop of Tab and not the focus, and does nothing for a disabled menu or while a menu is open",
      about: "export createMenubar",
      fixture: twoOn,
      assert: async (rendered) => {
        const { bar } = given(rendered);
        await soon(() => expect(bar.getEnabledIndexes()).toEqual([0, 2]));
        const focused = document.activeElement;
        bar.setActiveIndex(2);
        flush();
        expect(tabStopsOf(rendered)).toEqual([2]);
        expect(document.activeElement).toBe(focused);
        bar.setActiveIndex(1);
        flush();
        expect(tabStopsOf(rendered), "a disabled one").toEqual([0]);
        bar.openMenu(2);
        bar.setActiveIndex(0);
        flush();
        expect(tabStopsOf(rendered), "while one is open").toEqual([2]);
      },
      status: "holds",
    },
    {
      id: "createMenubar.open-index.controlled",
      says: "while openIndex is given the app decides: a command asks it, and the open menu stays until the app takes the change",
      about: "export createMenubar",
      fixture: target,
      assert: (rendered) => {
        const [openIndex, setOpenIndex] = createSignal<number | null>(null);
        const { bar, told } = holding(rendered, { openIndex });
        bar.openMenu(1);
        flush();
        expect([bar.openIndex(), bar.getOpenIndex()], "refused").toEqual([null, null]);
        expect(told()).toEqual([1]);
        setOpenIndex(1);
        flush();
        expect([bar.openIndex(), bar.activeIndex()], "taken").toEqual([1, 1]);
      },
      status: "holds",
    },
  ],
};
