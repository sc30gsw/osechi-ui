import { expect } from "vite-plus/test";
import {
  pickButton,
  combobox,
  type ComboboxEntry,
  field,
  heldOpen,
  holds,
  key,
  listOf,
  marked,
  once,
  option,
  optionAt,
  page,
  type Shown,
  shows,
  soon,
  targetOf,
  withStore,
} from "#/spec/combobox-reference.ts";
import { unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const about = "export createComboboxTargetProps";

const heard: string[] = [];

const says = (what: string) => () => void heard.push(what);

const listeners = {
  onDropdownOpen: (source: string) => void heard.push(`open ${source}`),
  onDropdownClose: (source: string) => void heard.push(`close ${source}`),
};

const onOptionSubmit = (value: unknown) => void heard.push(`submit ${String(value)}`);

type Given = {
  readonly type?: "input" | "button";
  readonly opened?: boolean;
  readonly props?: Props;
  readonly ofTarget?: Props;
  readonly ofElement?: Props;
  readonly ofOptions?: Props;
};

type Pressed = Shown & { readonly target: HTMLElement };

function onATarget(
  rendered: Rendered,
  { type = "input", opened = false, props, ofTarget, ofElement, ofOptions = {} }: Given = {},
): Pressed {
  const shown = withStore(rendered, { defaultOpened: opened, ...listeners }, (store) =>
    combobox(
      { store, onOptionSubmit, ...props },
      {
        ofTarget: { targetType: type, ...ofTarget },
        target: type === "button" ? pickButton(ofElement) : field(ofElement),
        ofOptions,
        options: [option("Apple"), option("Banana", { active: true }), option("Cherry")],
      },
    ),
  );
  heard.length = 0;
  return { ...shown, target: targetOf(shown) };
}

const pressing = (entry: Omit<ComboboxEntry, "status" | "fixture" | "about">): ComboboxEntry =>
  holds({ ...entry, about, fixture: page });

function hookOn(rendered: Rendered, options: Library.ComboboxTargetOptions): Fixture {
  const { createComboboxTargetProps } = rendered.exports as unknown as typeof Library;
  const element = () => {
    const given = createComboboxTargetProps(options);
    const made = document.createElement("input");
    made.ariaLabel = "Fruit";
    for (const [name, value] of Object.entries(given)) {
      if (typeof value === "string") made.setAttribute(name, value);
    }
    made.addEventListener("keydown", (event) => given.onKeyDown(event));
    return made;
  };
  return unbuilt("Combobox", { store: heldOpen, withinPortal: false }, [
    unbuilt("Box", { children: element }),
  ]);
}

const ariaOf = (target: HTMLElement) =>
  target
    .getAttributeNames()
    .filter((name) => /^(role|aria-.*|autocomplete|data-expanded|data-osechi-.*)$/.test(name))
    .filter((name) => name !== "aria-label");

export const comboboxKeys: readonly ComboboxEntry[] = [
  pressing({
    id: "Combobox.keys.arrow-opens",
    says: "ArrowDown or ArrowUp on a closed target opens the dropdown with keyboard and selects the active option, and the caret stays",
    assert: async (rendered) => {
      for (const name of ["ArrowDown", "ArrowUp"]) {
        const shown = onATarget(rendered);
        const event = key(shown.target, name);
        expect(event.defaultPrevented, "the caret stays").toBe(true);
        expect(heard, name).toEqual(["open keyboard"]);
        await shows(shown);
        expect(marked(shown)).toEqual([1]);
        shown.shown.unmount();
      }
    },
  }),
  pressing({
    id: "Combobox.keys.arrow-moves",
    says: "ArrowDown and ArrowUp on an open target select the next and the previous option, and the caret stays",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { opened: true });
      const seen = ["ArrowDown", "ArrowDown", "ArrowUp"].map((name) => [
        key(shown.target, name).defaultPrevented,
        ...marked(shown),
      ]);
      expect(seen).toEqual([
        [true, 0],
        [true, 1],
        [true, 0],
      ]);
      await once();
    },
  }),
  pressing({
    id: "Combobox.keys.enter-clicks",
    says: "Enter, or that of the number pad, clicks the selected option of an open dropdown and submits no form",
    assert: (rendered) => {
      const shown = onATarget(rendered, { opened: true });
      shown.store.selectOption(2);
      for (const code of ["Enter", "NumpadEnter"]) {
        heard.length = 0;
        expect(key(shown.target, "Enter", { code }).defaultPrevented, code).toBe(true);
        expect(heard, code).toEqual(["submit Cherry"]);
      }
    },
  }),
  pressing({
    id: "Combobox.keys.enter-nothing",
    says: "Enter on a field with nothing selected, or closed, is left to the page",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { opened: true });
      expect(key(shown.target, "Enter").defaultPrevented, "nothing selected").toBe(false);
      shown.store.selectOption(1);
      shown.store.closeDropdown();
      await shows(shown, false);
      heard.length = 0;
      expect(key(shown.target, "Enter").defaultPrevented, "closed").toBe(false);
      expect(heard).toEqual([]);
    },
  }),
  pressing({
    id: "Combobox.keys.enter-button",
    says: "Enter on a closed target of type button opens the dropdown with keyboard",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { type: "button" });
      expect(key(shown.target, "Enter").defaultPrevented).toBe(true);
      expect(heard).toEqual(["open keyboard"]);
      await shows(shown);
    },
  }),
  pressing({
    id: "Combobox.keys.escape",
    says: "Escape on an open target closes the dropdown with keyboard",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { opened: true });
      key(shown.target, "Escape");
      expect(heard).toEqual(["close keyboard"]);
      await shows(shown, false);
      key(shown.target, "Escape");
      expect(heard, "while closed").toEqual(["close keyboard"]);
    },
  }),
  pressing({
    id: "Combobox.keys.space",
    says: "Space toggles the dropdown of a target of type button with keyboard, and a field takes it",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { type: "button" });
      expect(key(shown.target, " ").defaultPrevented).toBe(true);
      await shows(shown);
      key(shown.target, " ");
      await shows(shown, false);
      expect(heard).toEqual(["open keyboard", "close keyboard"]);
      shown.shown.unmount();
      const typed = onATarget(rendered);
      expect(key(typed.target, " ").defaultPrevented, "in a field").toBe(false);
      expect(heard, "in a field").toEqual([]);
    },
  }),
  pressing({
    id: "Combobox.keys.composing",
    says: "a key an input method composes with, or an Enter of key code 229 that ends it, opens, moves and submits nothing",
    assert: async (rendered) => {
      const closed = onATarget(rendered);
      key(closed.target, "ArrowDown", { isComposing: true });
      await once();
      expect(heard, "closed").toEqual([]);
      closed.shown.unmount();
      const shown = onATarget(rendered, { opened: true });
      shown.store.selectOption(1);
      key(shown.target, "ArrowDown", { isComposing: true });
      key(shown.target, "Enter", { isComposing: true });
      key(shown.target, "Escape", { isComposing: true });
      const late = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true });
      Object.defineProperty(late, "keyCode", { value: 229 });
      shown.target.dispatchEvent(late);
      expect(heard, "open").toEqual([]);
      expect(marked(shown)).toEqual([1]);
    },
  }),
  pressing({
    id: "Combobox.keys.off",
    says: "with withKeyboardNavigation false, or unset in createComboboxTargetProps, a key calls onKeyDown alone",
    assert: async (rendered) => {
      const onKeyDown = says("own");
      const shown = onATarget(rendered, {
        ofTarget: { withKeyboardNavigation: false, onKeyDown },
      });
      key(shown.target, "ArrowDown");
      await once();
      expect(heard, "false").toEqual(["own"]);
      shown.shown.unmount();
      heard.length = 0;
      const hook = rendered.beside(hookOn(rendered, { onKeyDown }));
      expect(key(targetOf(rendered), "ArrowDown").defaultPrevented, "unset").toBe(false);
      expect(heard, "unset").toEqual(["own"]);
      hook.unmount();
    },
  }),
  pressing({
    id: "Combobox.keys.own-first",
    says: "the target's onKeyDown is called before its key is answered, and alone with readOnly",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { ofTarget: { onKeyDown: says("own") } });
      key(shown.target, "ArrowDown");
      expect(heard).toEqual(["own", "open keyboard"]);
      shown.shown.unmount();
      const readOnly = onATarget(rendered, {
        props: { readOnly: true },
        ofTarget: { onKeyDown: says("own") },
      });
      key(readOnly.target, "ArrowDown");
      await once();
      expect(heard, "with readOnly").toEqual(["own"]);
    },
  }),
  pressing({
    id: "Combobox.keys.click-focuses",
    says: "a click on a target of type button focuses it and then calls onClick, and one on a field only calls onClick",
    assert: (rendered) => {
      const onClick = ({ currentTarget }: Event) =>
        void heard.push(`click ${currentTarget === document.activeElement}`);
      const shown = onATarget(rendered, { type: "button", ofTarget: { onClick } });
      shown.target.click();
      expect(heard).toEqual(["click true"]);
      shown.shown.unmount();
      onATarget(rendered, { ofTarget: { onClick } }).target.click();
      expect(heard).toEqual(["click false"]);
    },
  }),
  pressing({
    id: "Combobox.aria.base",
    says: "a target has aria-haspopup listbox, and while open aria-controls names the list and data-expanded is set",
    assert: async (rendered) => {
      const shown = onATarget(rendered);
      const read = () =>
        ["aria-haspopup", "aria-controls", "data-expanded"].map((name) =>
          shown.target.getAttribute(name),
        );
      expect(read(), "closed").toEqual(["listbox", null, null]);
      shown.store.openDropdown();
      await soon(() => expect(read(), "open").toEqual(["listbox", listOf(shown).id, "true"]));
    },
  }),
  pressing({
    id: "Combobox.aria.expanded",
    says: "a target has no role and no aria-expanded, and with withExpandedAttribute is a combobox whose aria-expanded follows the dropdown",
    assert: async (rendered) => {
      const without = onATarget(rendered);
      expect(["role", "aria-expanded"].map((name) => without.target.getAttribute(name))).toEqual([
        null,
        null,
      ]);
      without.shown.unmount();
      const shown = onATarget(rendered, { ofTarget: { withExpandedAttribute: true } });
      const read = () => ["role", "aria-expanded"].map((name) => shown.target.getAttribute(name));
      expect(read(), "closed").toEqual(["combobox", "false"]);
      shown.store.openDropdown();
      await soon(() => expect(read(), "open").toEqual(["combobox", "true"]));
    },
  }),
  pressing({
    id: "Combobox.aria.active-descendant",
    says: "aria-activedescendant names the option an arrow key selects, and nothing after the dropdown closes and opens again",
    assert: async (rendered) => {
      const shown = onATarget(rendered, { opened: true });
      const named = () => shown.target.getAttribute("aria-activedescendant");
      expect(named(), "at first").toBeNull();
      key(shown.target, "ArrowDown");
      await soon(() => expect(named(), "selected").toBe(optionAt(shown, 0).id));
      shown.store.closeDropdown();
      await soon(() => expect(named(), "closed").toBeNull());
      shown.store.openDropdown();
      await shows(shown);
      expect(named(), "open again").toBeNull();
    },
  }),
  pressing({
    id: "Combobox.aria.stop-propagation",
    says: "a target has data-osechi-stop-propagation while its dropdown is open",
    assert: async (rendered) => {
      const { store, target } = onATarget(rendered);
      const has = () => target.hasAttribute("data-osechi-stop-propagation");
      expect(has(), "closed").toBe(false);
      store.openDropdown();
      await soon(() => expect(has(), "open").toBe(true));
    },
  }),
  pressing({
    id: "Combobox.aria.autocomplete",
    says: "autocomplete of a target is the browser's completion of its field",
    assert: (rendered) => {
      const { target } = onATarget(rendered, { ofTarget: { autocomplete: "country" } });
      expect(target.getAttribute("autocomplete")).toBe("country");
    },
  }),
  pressing({
    id: "Combobox.aria.off",
    says: "with withAriaAttributes false, or unset in createComboboxTargetProps, a target has none of these attributes and its keys still work",
    assert: async (rendered) => {
      const shown = onATarget(rendered, {
        opened: true,
        ofTarget: { withAriaAttributes: false, withExpandedAttribute: true },
      });
      expect(ariaOf(shown.target), "false").toEqual([]);
      key(shown.target, "ArrowDown");
      expect(marked(shown)).toEqual([0]);
      await once();
      expect(ariaOf(shown.target), "after a key").toEqual([]);
      shown.shown.unmount();
      const hook = rendered.beside(hookOn(rendered, { withExpandedAttribute: true }));
      expect(ariaOf(targetOf(rendered)), "unset").toEqual([]);
      hook.unmount();
    },
  }),
];
