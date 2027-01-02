import { expect, vi } from "vite-plus/test";
import { soon } from "#/spec/fixtures.ts";
import {
  combobox,
  type ComboboxEntry,
  fruit,
  holds,
  marked,
  once,
  option,
  optionAt,
  page,
  shows,
  type StoreOptions,
  targetOf,
  withStore,
} from "#/spec/combobox-reference.ts";
import type { Children, Props, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const heard: string[] = [];

const listeners = {
  onOpenedChange: (opened: boolean) => void heard.push(`asked ${opened}`),
  onDropdownOpen: (source: string) => void heard.push(`open ${source}`),
  onDropdownClose: (source: string) => void heard.push(`close ${source}`),
};

function heardBy(act: () => void): string[] {
  heard.length = 0;
  act();
  return heard.splice(0);
}

const stored = (
  entry: Omit<ComboboxEntry, "status" | "fixture" | "about">,
  about: ComboboxEntry["about"] = "export createCombobox",
): ComboboxEntry => holds({ ...entry, about, fixture: page });

const listed = (
  rendered: Rendered,
  options: Children,
  given: StoreOptions = {},
  props: Props = {},
) => withStore(rendered, given, (store) => combobox({ store, ...props }, { options }));

const twoOfFour = [
  option("Apple", { disabled: true }),
  option("Banana"),
  option("Cherry", { disabled: true }),
  option("Date"),
];

async function scrolledTo(act: () => unknown): Promise<unknown[]> {
  const seen: unknown[] = [];
  const watched = vi
    .spyOn(Element.prototype, "scrollIntoView")
    .mockImplementation(function scrollIntoView(this: Element, given) {
      seen.push([this.textContent, typeof given === "object" ? given.behavior : given]);
    });
  try {
    act();
    await once();
  } finally {
    watched.mockRestore();
  }
  return seen;
}

function optionElement(text: string): HTMLElement {
  const element = document.createElement("div");
  element.setAttribute("data-combobox-option", "");
  element.id = `shadow-${text}`;
  element.textContent = text;
  return element;
}

export const comboboxStore: readonly ComboboxEntry[] = [
  stored({
    id: "Combobox.store.uncontrolled",
    says: "a store of createCombobox opens, closes and toggles; it starts closed, or open with defaultOpened",
    assert: async (rendered) => {
      const { store } = withStore(rendered);
      expect(store.dropdownOpened(), "at first").toBe(false);
      store.openDropdown();
      await soon(() => expect(store.dropdownOpened(), "opened").toBe(true));
      expect(store.isDropdownOpened(), "opened").toBe(true);
      store.toggleDropdown();
      await soon(() => expect(store.dropdownOpened(), "toggled").toBe(false));
      store.toggleDropdown();
      store.closeDropdown();
      await once();
      expect(store.dropdownOpened(), "toggled and closed").toBe(false);
      expect(withStore(rendered, { defaultOpened: true }).store.dropdownOpened()).toBe(true);
    },
  }),
  stored({
    id: "Combobox.store.controlled",
    says: "a store whose app holds opened stays as the app has it, and onOpenedChange is called with what was asked",
    assert: async (rendered) => {
      const { store } = withStore(rendered, { opened: true, ...listeners });
      expect(heardBy(() => store.closeDropdown())).toEqual(["asked false", "close unknown"]);
      await once();
      expect(heardBy(() => store.toggleDropdown("mouse"))).toEqual(["asked false", "close mouse"]);
      await once();
      expect(store.dropdownOpened()).toBe(true);
    },
  }),
  stored({
    id: "Combobox.store.on-open",
    says: "onDropdownOpen is called once with the source an opening is given, unknown unless given, and not while it is open",
    assert: async (rendered) => {
      const { store } = withStore(rendered, listeners);
      expect(heardBy(() => store.openDropdown())).toEqual(["asked true", "open unknown"]);
      await once();
      expect(
        heardBy(() => store.openDropdown("mouse")),
        "while open",
      ).toEqual([]);
      store.closeDropdown();
      await once();
      expect(heardBy(() => store.openDropdown("mouse"))).toEqual(["asked true", "open mouse"]);
    },
  }),
  stored({
    id: "Combobox.store.on-close",
    says: "onDropdownClose is called once with the source a closing is given, unknown unless given, and not while it is closed",
    assert: async (rendered) => {
      const { store } = withStore(rendered, { defaultOpened: true, ...listeners });
      expect(heardBy(() => store.closeDropdown())).toEqual(["asked false", "close unknown"]);
      await once();
      expect(
        heardBy(() => store.closeDropdown("mouse")),
        "while closed",
      ).toEqual([]);
      store.openDropdown();
      await once();
      expect(heardBy(() => store.toggleDropdown("keyboard"))).toEqual([
        "asked false",
        "close keyboard",
      ]);
    },
  }),
  stored({
    id: "Combobox.store.same-tick",
    says: "a store asked twice to close before the page updates calls onDropdownClose once",
    assert: (rendered) => {
      const { store } = withStore(rendered, { defaultOpened: true, ...listeners });
      expect(
        heardBy(() => {
          store.closeDropdown("mouse");
          store.closeDropdown("keyboard");
        }),
      ).toEqual(["asked false", "close mouse"]);
    },
  }),
  stored({
    id: "Combobox.store.select",
    says: "selectOption marks the option at an index alone, gives its id and scrolls it into view",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectOption(0);
      const scrolled = await scrolledTo(() =>
        expect(shown.store.selectOption(1)).toBe(optionAt(shown, 1).id),
      );
      expect(optionAt(shown, 1).id, "its id").not.toBe("");
      expect(marked(shown)).toEqual([1]);
      expect(scrolled).toEqual([["Banana", "instant"]]);
    },
  }),
  stored({
    id: "Combobox.store.select-wraps",
    says: "an index past the end selects the first option, and one below 0 the last",
    assert: (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectOption(fruit.length);
      expect(marked(shown), "past the end").toEqual([0]);
      shown.store.selectOption(-1);
      expect(marked(shown), "below 0").toEqual([2]);
    },
  }),
  stored({
    id: "Combobox.store.select-disabled",
    says: "selectOption of a disabled option gives null and leaves the mark, and the index is that of the disabled option",
    assert: (rendered) => {
      const shown = listed(rendered, twoOfFour);
      shown.store.selectOption(1);
      expect(shown.store.selectOption(2)).toBeNull();
      expect(marked(shown)).toEqual([1]);
      expect(shown.store.getSelectedOptionIndex()).toBe(2);
    },
  }),
  stored({
    id: "Combobox.store.select-no-list",
    says: "a store whose list is not on the page selects nothing",
    assert: (rendered) => {
      const shown = listed(rendered, "", {}, { keepMounted: false });
      expect(shown.store.selectOption(0)).toBeNull();
      expect(shown.store.selectFirstOption()).toBeNull();
      expect(shown.store.getSelectedOptionIndex()).toBe(-1);
      expect(shown.store.selectNextOption()).toBeNull();
      expect(shown.store.getSelectedOptionIndex(), "after the next").toBe(-1);
    },
  }),
  stored({
    id: "Combobox.store.next",
    says: "selectNextOption selects the next option that is not disabled, and after the last the first",
    assert: (rendered) => {
      const shown = listed(rendered, twoOfFour);
      const seen = [1, 2, 3].map(() => {
        shown.store.selectNextOption();
        return marked(shown);
      });
      expect(seen).toEqual([[1], [3], [1]]);
    },
  }),
  stored({
    id: "Combobox.store.previous",
    says: "selectPreviousOption selects the previous option that is not disabled, and before the first the last",
    assert: (rendered) => {
      const shown = listed(rendered, twoOfFour);
      shown.store.selectOption(3);
      const seen = [1, 2].map(() => {
        shown.store.selectPreviousOption();
        return marked(shown);
      });
      expect(seen).toEqual([[1], [3]]);
    },
  }),
  stored({
    id: "Combobox.store.no-loop",
    says: "with loop={false} the selection stays on the option at an end",
    assert: (rendered) => {
      const shown = withStore(rendered, { loop: false });
      shown.store.selectOption(2);
      expect(shown.store.selectNextOption(), "past the last").toBe(optionAt(shown, 2).id);
      expect(marked(shown)).toEqual([2]);
      shown.store.selectOption(0);
      shown.store.selectPreviousOption();
      expect(marked(shown), "before the first").toEqual([0]);
    },
  }),
  stored({
    id: "Combobox.store.nothing-selected",
    says: "with nothing selected selectNextOption selects the first option, and selectPreviousOption the last",
    assert: (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectNextOption();
      expect(marked(shown), "next").toEqual([0]);
      shown.store.resetSelectedOption();
      shown.store.selectPreviousOption();
      expect(marked(shown), "previous").toEqual([2]);
    },
  }),
  stored({
    id: "Combobox.store.first",
    says: "selectFirstOption selects the first option that is not disabled, and none when each is disabled",
    assert: (rendered) => {
      const shown = listed(rendered, twoOfFour);
      expect(shown.store.selectFirstOption()).toBe(optionAt(shown, 1).id);
      expect(marked(shown)).toEqual([1]);
      shown.shown.unmount();
      const none = listed(rendered, [option("Apple", { disabled: true })]);
      expect(none.store.selectFirstOption()).toBeNull();
      expect(marked(none)).toEqual([]);
    },
  }),
  stored({
    id: "Combobox.store.last",
    says: "selectLastOption selects the last option that is not disabled, and none when each is disabled",
    assert: (rendered) => {
      const shown = listed(rendered, [...twoOfFour, option("Elder", { disabled: true })]);
      expect(shown.store.selectLastOption()).toBe(optionAt(shown, 3).id);
      expect(marked(shown)).toEqual([3]);
      shown.shown.unmount();
      const none = listed(rendered, [option("Apple", { disabled: true })]);
      expect(none.store.selectLastOption()).toBeNull();
      expect(marked(none)).toEqual([]);
    },
  }),
  stored({
    id: "Combobox.store.active",
    says: "selectActiveOption selects the option with active, or the one at index 0 when none has it",
    assert: (rendered) => {
      const shown = listed(rendered, [option("Apple"), option("Banana", { active: true })]);
      shown.store.selectActiveOption();
      expect(marked(shown), "an active one").toEqual([1]);
      shown.shown.unmount();
      const none = withStore(rendered);
      none.store.selectActiveOption();
      expect(marked(none), "none").toEqual([0]);
    },
  }),
  stored({
    id: "Combobox.store.reset",
    says: "resetSelectedOption leaves no option marked and the index at -1",
    assert: (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectOption(1);
      shown.store.resetSelectedOption();
      expect(marked(shown)).toEqual([]);
      expect(shown.store.getSelectedOptionIndex()).toBe(-1);
    },
  }),
  stored({
    id: "Combobox.store.click",
    says: "clickSelectedOption clicks the selected option once, and nothing after a reset",
    assert: (rendered) => {
      const submitted: unknown[] = [];
      const onOptionSubmit = (value: unknown) => void submitted.push(value);
      const { store } = withStore(rendered, {}, (given) =>
        combobox({ store: given, onOptionSubmit }),
      );
      store.selectOption(1);
      store.clickSelectedOption();
      expect(submitted).toEqual(["Banana"]);
      store.resetSelectedOption();
      store.clickSelectedOption();
      expect(submitted, "after a reset").toEqual(["Banana"]);
    },
  }),
  stored({
    id: "Combobox.store.update-number",
    says: "updateSelectedOptionIndex given a number sets the index at once and moves no mark, and with scrollIntoView scrolls to the option",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectOption(0);
      shown.store.updateSelectedOptionIndex(2);
      expect(shown.store.getSelectedOptionIndex()).toBe(2);
      expect(marked(shown)).toEqual([0]);
      expect(
        await scrolledTo(() => shown.store.updateSelectedOptionIndex(1, { scrollIntoView: true })),
      ).toEqual([["Banana", "instant"]]);
    },
  }),
  stored({
    id: "Combobox.store.update-selected",
    says: "updateSelectedOptionIndex with nothing or selected sets, once the page has updated, the index of the marked option, or -1, and with scrollIntoView scrolls to it",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      shown.store.selectOption(1);
      optionAt(shown, 0).remove();
      shown.store.updateSelectedOptionIndex();
      expect(shown.store.getSelectedOptionIndex(), "before the update").toBe(1);
      await once();
      expect(shown.store.getSelectedOptionIndex(), "after it").toBe(0);
      expect(
        await scrolledTo(() =>
          shown.store.updateSelectedOptionIndex("selected", { scrollIntoView: true }),
        ),
      ).toEqual([["Banana", "instant"]]);
      optionAt(shown, 0).removeAttribute("data-combobox-selected");
      shown.store.updateSelectedOptionIndex("selected");
      await once();
      expect(shown.store.getSelectedOptionIndex(), "none marked").toBe(-1);
    },
  }),
  stored({
    id: "Combobox.store.update-active",
    says: "updateSelectedOptionIndex with active sets the index of the active option once the page has updated",
    assert: async (rendered) => {
      const shown = listed(rendered, [option("Apple"), option("Banana", { active: true })]);
      shown.store.updateSelectedOptionIndex("active");
      expect(shown.store.getSelectedOptionIndex(), "before the update").toBe(-1);
      await once();
      expect(shown.store.getSelectedOptionIndex(), "after it").toBe(1);
    },
  }),
  stored({
    id: "Combobox.store.update-active-newer",
    says: "an option selected after updateSelectedOptionIndex with active, and before the page updates, keeps the index",
    assert: async (rendered) => {
      const shown = listed(rendered, [
        option("Apple"),
        option("Banana", { active: true }),
        option("Cherry"),
      ]);
      shown.store.updateSelectedOptionIndex("active");
      shown.store.selectOption(2);
      await once();
      expect(shown.store.getSelectedOptionIndex()).toBe(2);
      expect(marked(shown)).toEqual([2]);
    },
  }),
  stored({
    id: "Combobox.store.update-skipped",
    says: "a later updateSelectedOptionIndex takes the place of one that waits, and one with skipIfPending leaves it",
    assert: async (rendered) => {
      const shown = listed(rendered, [option("Apple"), option("Banana", { active: true })]);
      shown.store.updateSelectedOptionIndex("active");
      shown.store.updateSelectedOptionIndex("selected", { skipIfPending: true });
      await once();
      expect(shown.store.getSelectedOptionIndex(), "left").toBe(1);
      shown.store.updateSelectedOptionIndex("active");
      shown.store.updateSelectedOptionIndex("selected");
      await once();
      expect(shown.store.getSelectedOptionIndex(), "taken").toBe(-1);
    },
  }),
  stored({
    id: "Combobox.store.selected-id",
    says: "getSelectedOptionId gives the id of the selected option at once, and selectedOptionId follows; both are null after a reset and once the option has left the page",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      const { store } = shown;
      expect([store.getSelectedOptionId(), store.selectedOptionId()], "at first").toEqual([
        null,
        null,
      ]);
      store.selectOption(1);
      expect(store.getSelectedOptionId(), "at once").toBe(optionAt(shown, 1).id);
      await soon(() => expect(store.selectedOptionId()).toBe(optionAt(shown, 1).id));
      store.resetSelectedOption();
      expect(store.getSelectedOptionId(), "after a reset").toBeNull();
      store.selectOption(2);
      shown.shown.unmount();
      await soon(() => expect(store.selectedOptionId(), "off the page").toBeNull());
      expect(store.getSelectedOptionIndex(), "off the page").toBe(-1);
    },
  }),
  stored({
    id: "Combobox.store.index",
    says: "getSelectedOptionIndex gives the index at once, and selectedOptionIndex follows once the page has updated",
    assert: async (rendered) => {
      const { store } = withStore(rendered);
      store.selectOption(1);
      expect(store.getSelectedOptionIndex(), "at once").toBe(1);
      await soon(() => expect(store.selectedOptionIndex(), "after").toBe(1));
    },
  }),
  stored({
    id: "Combobox.store.scroll-behavior",
    says: "an option is scrolled into view instantly, or by scrollBehavior",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      expect(await scrolledTo(() => shown.store.selectOption(0))).toEqual([["Apple", "instant"]]);
      shown.shown.unmount();
      const { store } = withStore(rendered, { scrollBehavior: "smooth" });
      expect(await scrolledTo(() => store.selectOption(0))).toEqual([["Apple", "smooth"]]);
    },
  }),
  stored({
    id: "Combobox.store.shadow",
    says: "a store whose target is in a shadow root, or in one inside another, selects, resets and clicks the options of the list in it",
    assert: (rendered) => {
      const host = document.createElement("div");
      rendered.container.append(host);
      const outer = host.attachShadow({ mode: "open" });
      const innerHost = document.createElement("div");
      const target = document.createElement("input");
      const list = document.createElement("div");
      list.id = "list-in-the-shadow";
      const [apple, banana] = [optionElement("Apple"), optionElement("Banana")];
      const clicks: string[] = [];
      banana.addEventListener("click", () => void clicks.push("Banana"));
      const inner = innerHost.attachShadow({ mode: "open" });
      const mark = () => [apple, banana].map((each) => each.hasAttribute("data-combobox-selected"));
      for (const root of [outer, inner]) {
        outer.append(innerHost);
        list.append(apple, banana);
        root.append(target, list);
        const { createCombobox } = rendered.exports as unknown as typeof Library;
        const store = rendered.inside(() => createCombobox());
        store.targetRef(target);
        store.setListId(list.id);
        expect(store.selectOption(1), "its id").toBe("shadow-Banana");
        expect(mark(), "selected").toEqual([false, true]);
        store.clickSelectedOption();
        store.resetSelectedOption();
        expect(mark(), "reset").toEqual([false, false]);
      }
      expect(clicks).toEqual(["Banana", "Banana"]);
    },
  }),
  stored({
    id: "Combobox.store.list-id",
    says: "listId is null, then the id setListId is given, which getListId gives at once",
    assert: async (rendered) => {
      const { createCombobox } = rendered.exports as unknown as typeof Library;
      const store = rendered.inside(() => createCombobox());
      expect(store.listId()).toBeNull();
      store.setListId("fruit");
      expect(store.getListId(), "at once").toBe("fruit");
      await soon(() => expect(store.listId()).toBe("fruit"));
    },
  }),
  stored({
    id: "Combobox.store.focus",
    says: "focusTarget and focusSearchInput focus the target and the search field once the page has updated",
    assert: async (rendered) => {
      const shown = withStore(rendered);
      const search = document.createElement("input");
      rendered.container.append(search);
      shown.store.searchRef(search);
      shown.store.focusTarget();
      expect(document.activeElement, "at once").not.toBe(targetOf(shown));
      await soon(() => expect(document.activeElement, "the target").toBe(targetOf(shown)));
      shown.store.focusSearchInput();
      await soon(() => expect(document.activeElement, "the search").toBe(search));
    },
  }),
  stored({
    id: "Combobox.store.leaves",
    says: "nothing that waits for the page's update runs once the store's component has left the page",
    assert: async (rendered) => {
      const { createCombobox } = rendered.exports as unknown as typeof Library;
      const store = rendered.inside(() => createCombobox());
      const target = document.createElement("input");
      document.body.append(target);
      const ran: string[] = [];
      target.addEventListener("focus", () => void ran.push("focus"));
      store.targetRef(target);
      store.updateSelectedOptionIndex(3);
      store.focusTarget();
      store.updateSelectedOptionIndex("selected");
      rendered.leave();
      await once();
      await once();
      target.remove();
      expect(ran).toEqual([]);
      expect(store.getSelectedOptionIndex()).toBe(3);
    },
  }),
];

type VirtualOptions = Library.VirtualizedComboboxStoreOptions;

function virtual(rendered: Rendered, given: Partial<VirtualOptions> = {}) {
  const { createVirtualizedCombobox } = rendered.exports as unknown as typeof Library;
  const calls: string[] = [];
  const held = { index: -1 };
  const store = rendered.inside(() =>
    createVirtualizedCombobox({
      totalOptionsCount: 4,
      getOptionId: (index) => `option-${index}`,
      selectedOptionIndex: () => held.index,
      setSelectedOptionIndex: (index) => {
        held.index = index;
        calls.push(`set ${index}`);
      },
      onSelectedOptionSubmit: (index) => void calls.push(`submit ${index}`),
      ...given,
    }),
  );
  return { store, held, heardFrom: (act: () => unknown) => [act(), ...calls.splice(0)] };
}

const virtually = (entry: Omit<ComboboxEntry, "status" | "fixture" | "about">) =>
  stored(entry, "export createVirtualizedCombobox");

const endsDisabled = { isOptionDisabled: (index: number) => index === 0 || index === 2 };

export const comboboxVirtualStore: readonly ComboboxEntry[] = [
  virtually({
    id: "Combobox.virtual.opened",
    says: "a store of createVirtualizedCombobox opens, closes and toggles as one of createCombobox does, held by its app or not",
    assert: async (rendered) => {
      const { store } = virtual(rendered, listeners);
      const { shown, ...page } = { ...rendered, shown: rendered.beside(combobox({ store })) };
      expect(heardBy(() => store.toggleDropdown("mouse"))).toEqual(["asked true", "open mouse"]);
      await shows(page);
      expect(heardBy(() => store.closeDropdown())).toEqual(["asked false", "close unknown"]);
      await shows(page, false);
      shown.unmount();
      const held = virtual(rendered, { ...listeners, opened: true }).store;
      expect(heardBy(() => held.closeDropdown())).toEqual(["asked false", "close unknown"]);
      await once();
      expect(held.dropdownOpened()).toBe(true);
    },
  }),
  virtually({
    id: "Combobox.virtual.no-options",
    says: "a virtualized store with no options, or with no arguments, selects none and sets -1",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, { totalOptionsCount: 0 });
      expect(heardFrom(() => store.selectOption(0))).toEqual([null, "set -1"]);
      expect(heardFrom(() => store.selectNextOption())).toEqual([null, "set -1"]);
      const { createVirtualizedCombobox } = rendered.exports as unknown as typeof Library;
      const empty = rendered.inside(() => createVirtualizedCombobox());
      expect([empty.selectFirstOption(), empty.selectedOptionIndex()]).toEqual([null, -1]);
    },
  }),
  virtually({
    id: "Combobox.virtual.select",
    says: "selectOption sets an index and gives the id of getOptionId; one past the end is the first and one below 0 the last",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered);
      expect(heardFrom(() => store.selectOption(2))).toEqual(["option-2", "set 2"]);
      expect(heardFrom(() => store.selectOption(4))).toEqual(["option-0", "set 0"]);
      expect(heardFrom(() => store.selectOption(-1))).toEqual(["option-3", "set 3"]);
      expect([store.selectedOptionIndex(), store.getSelectedOptionIndex()]).toEqual([3, 3]);
    },
  }),
  virtually({
    id: "Combobox.virtual.select-disabled",
    says: "selectOption of an option that isOptionDisabled names gives null and sets nothing",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, endsDisabled);
      expect(heardFrom(() => store.selectOption(2))).toEqual([null]);
    },
  }),
  virtually({
    id: "Combobox.virtual.next-previous",
    says: "the selection passes over disabled options, and the ends join unless loop is false",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, endsDisabled);
      const next = () => store.selectNextOption();
      const previous = () => store.selectPreviousOption();
      expect([next, next, next, previous].flatMap(heardFrom)).toEqual([
        "option-1",
        "set 1",
        "option-3",
        "set 3",
        "option-1",
        "set 1",
        "option-3",
        "set 3",
      ]);
      const ending = virtual(rendered, { loop: false });
      ending.held.index = 3;
      expect(ending.heardFrom(() => ending.store.selectNextOption())).toEqual([
        "option-3",
        "set 3",
      ]);
    },
  }),
  virtually({
    id: "Combobox.virtual.first",
    says: "selectFirstOption of a virtualized store selects the first option that is not disabled",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, endsDisabled);
      expect(heardFrom(() => store.selectFirstOption())).toEqual(["option-1", "set 1"]);
    },
  }),
  virtually({
    id: "Combobox.virtual.last",
    says: "selectLastOption of a virtualized store selects the last option that is not disabled",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, {
        isOptionDisabled: (index: number) => index === 3,
      });
      expect(heardFrom(() => store.selectLastOption())).toEqual(["option-2", "set 2"]);
    },
  }),
  virtually({
    id: "Combobox.virtual.selected-id",
    says: "the selected id of a virtualized store is the one getOptionId gives for the app's index, and null for one out of range",
    assert: (rendered) => {
      const { store, held } = virtual(rendered);
      const seen = [0, 2, -1, 4].map((index) => {
        held.index = index;
        return [store.selectedOptionId(), store.getSelectedOptionId()];
      });
      expect(seen).toEqual([
        ["option-0", "option-0"],
        ["option-2", "option-2"],
        [null, null],
        [null, null],
      ]);
    },
  }),
  virtually({
    id: "Combobox.virtual.active",
    says: "selectActiveOption selects the option at activeOptionIndex, or the first without it and for -1",
    assert: (rendered) => {
      const active = virtual(rendered, { activeOptionIndex: 2 });
      expect(active.heardFrom(() => active.store.selectActiveOption())).toEqual([
        "option-2",
        "set 2",
      ]);
      for (const given of [{}, { activeOptionIndex: -1 }]) {
        const none = virtual(rendered, given);
        expect(none.heardFrom(() => none.store.selectActiveOption())).toEqual([
          "option-0",
          "set 0",
        ]);
      }
    },
  }),
  virtually({
    id: "Combobox.virtual.submit",
    says: "clickSelectedOption calls onSelectedOptionSubmit with the selected index, and not for one out of range or disabled",
    assert: (rendered) => {
      const { store, held, heardFrom } = virtual(rendered, endsDisabled);
      const submits = [1, 2, -1, 4].map((index) => {
        held.index = index;
        return heardFrom(() => store.clickSelectedOption());
      });
      expect(submits).toEqual([[undefined, "submit 1"], [undefined], [undefined], [undefined]]);
      const first = virtual(rendered);
      first.held.index = 0;
      expect(first.heardFrom(() => first.store.clickSelectedOption())).toEqual([
        undefined,
        "submit 0",
      ]);
    },
  }),
  virtually({
    id: "Combobox.virtual.at-once",
    says: "the calls of one turn on a virtualized store follow each other: each reads the index the one before it asked for, and after the turn it is the app's again",
    assert: async (rendered) => {
      const { store, held, heardFrom } = virtual(rendered, {
        setSelectedOptionIndex: () => {},
      });
      held.index = 1;
      await Promise.resolve();
      store.selectOption(3);
      expect(store.getSelectedOptionIndex()).toBe(3);
      expect(heardFrom(() => store.clickSelectedOption())).toEqual([undefined, "submit 3"]);
      expect(store.selectNextOption()).toBe("option-0");
      await soon(() => expect(store.getSelectedOptionIndex()).toBe(1));
      const beforeTheEndOfTheSecondTurn = new Promise<number>((read) => {
        setTimeout(() => {
          setTimeout(() => read(store.getSelectedOptionIndex()));
          store.selectOption(2);
        });
      });
      store.selectOption(3);
      expect(await beforeTheEndOfTheSecondTurn).toBe(2);
    },
  }),
  virtually({
    id: "Combobox.virtual.reset",
    says: "resetSelectedOption of a virtualized store sets -1",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered);
      expect(heardFrom(() => store.resetSelectedOption())).toEqual([undefined, "set -1"]);
    },
  }),
  virtually({
    id: "Combobox.virtual.update",
    says: "updateSelectedOptionIndex sets a number, activeOptionIndex for active, and nothing for selected",
    assert: (rendered) => {
      const { store, heardFrom } = virtual(rendered, { activeOptionIndex: 2 });
      expect(heardFrom(() => store.updateSelectedOptionIndex(3))).toEqual([undefined, "set 3"]);
      expect(heardFrom(() => store.updateSelectedOptionIndex("active"))).toEqual([
        undefined,
        "set 2",
      ]);
      expect(heardFrom(() => store.updateSelectedOptionIndex("selected"))).toEqual([undefined]);
      expect(heardFrom(() => store.updateSelectedOptionIndex())).toEqual([undefined]);
    },
  }),
];
