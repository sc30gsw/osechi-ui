import { untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { listedIn, moveMark } from "#/src/combobox-listed.ts";
import {
  firstIndex,
  indexOnceUpdated,
  lastIndex,
  listedIndex,
  nextIndex,
  noOption,
  previousIndex,
} from "#/src/combobox-states.ts";
import {
  type ComboboxDropdownOptions,
  type ComboboxStore,
  createKept,
  createStoreAroundTheOptions,
  createWaitsForTheUpdate,
} from "#/src/combobox-store.ts";
import { clickForTheUser } from "#/src/shown-value.ts";

/** @public */
export type ComboboxStoreOptions = ComboboxDropdownOptions & {
  /** On unless `false`: the arrow keys go from the last option to the first and back. */
  loop?: MaybeAccessor<boolean | undefined>;
  /** How a selected option is scrolled into view, `instant` unless given. */
  scrollBehavior?: MaybeAccessor<ScrollBehavior | undefined>;
};

/**
 * The state of a `Combobox`: whether its dropdown is open and which option the keys have selected.
 * Give it to `Combobox` as `store`. The selected option is the one with the attribute
 * `data-combobox-selected`, which the store moves over the elements of the list, so an option can
 * be any element with `data-combobox-option`.
 *
 * ```tsx
 * const combobox = createCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
 * <Combobox store={combobox} onOptionSubmit={(value) => { setValue(value); combobox.closeDropdown(); }}>
 * ```
 * @public
 */
export function createCombobox(options: ComboboxStoreOptions = {}): ComboboxStore {
  const afterTheUpdate = createWaitsForTheUpdate();
  const { list, ...around } = createStoreAroundTheOptions(options, afterTheUpdate);
  const index = createKept<number>(noOption);
  const selectedId = createKept<string | null>(null);
  let awaited: symbol | undefined;
  let selections = 0;

  const loops = () => untrack(() => access(options.loop)) ?? true;
  const scrollTo = (element: HTMLElement | undefined) =>
    element?.scrollIntoView({
      block: "nearest",
      behavior: untrack(() => access(options.scrollBehavior)) ?? "instant",
    });

  const selectOption = (wanted: number): string | null => {
    const listed = listedIn(list());
    const place = listedIndex(wanted, listed.total);
    index.keep(place);
    if (place === noOption) selectedId.keep(null);
    const option = listed.elements[place];
    const id = option?.id || null;
    if (option === undefined || listed.isDisabled(place)) return null;
    selections += 1;
    moveMark(listed, option);
    selectedId.keep(id);
    scrollTo(option);
    return id;
  };

  return {
    ...around,
    selectedOptionIndex: index.shown,
    getSelectedOptionIndex: index.now,
    selectedOptionId: selectedId.shown,
    getSelectedOptionId: selectedId.now,
    selectOption,
    selectActiveOption: () => {
      const active = listedIn(list()).indexOf("active");
      return selectOption(active === noOption ? 0 : active);
    },
    selectFirstOption: () => selectOption(firstIndex(listedIn(list()))),
    selectLastOption: () => selectOption(lastIndex(listedIn(list()))),
    selectNextOption: () => selectOption(nextIndex(index.now(), listedIn(list()), loops())),
    selectPreviousOption: () => selectOption(previousIndex(index.now(), listedIn(list()), loops())),
    resetSelectedOption: () => {
      index.keep(noOption);
      selectedId.keep(null);
      moveMark(listedIn(list()), undefined);
    },
    clickSelectedOption: () => {
      const selected = listedIn(list()).elements[index.now()];
      if (selected !== undefined) clickForTheUser(selected);
    },
    updateSelectedOptionIndex: (
      target = "selected",
      { scrollIntoView = false, skipIfPending = false } = {},
    ) => {
      if (typeof target === "number") {
        index.keep(target);
        if (scrollIntoView) scrollTo(listedIn(list()).elements[target]);
        return;
      }
      if (skipIfPending && awaited !== undefined) return;
      const before = selections;
      const asked = Symbol(target);
      awaited = asked;
      afterTheUpdate(() => {
        if (awaited !== asked) return;
        awaited = undefined;
        const listed = listedIn(list());
        const updated = indexOnceUpdated(
          target,
          { active: listed.indexOf("active"), selected: listed.indexOf("selected") },
          selections !== before,
        );
        index.keep(updated);
        const marked = listed.elements[listed.indexOf("selected")]?.id || null;
        if (target === "selected") selectedId.keep(marked);
        else if (listed.elements.every(({ id }) => id !== selectedId.now())) selectedId.keep(null);
        if (scrollIntoView) scrollTo(listed.elements[updated]);
      });
    },
  };
}
