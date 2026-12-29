import { createEffect, latest, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import {
  firstIndex,
  lastIndex,
  listedIndex,
  nextIndex,
  noOption,
  previousIndex,
} from "#/src/combobox-states.ts";
import {
  type ComboboxDropdownOptions,
  type ComboboxStore,
  createStoreAroundTheOptions,
  createWaitsForTheUpdate,
} from "#/src/combobox-store.ts";
import { rendersPartOfItsOptions } from "#/src/combobox-typed.ts";

/** @public */
export type VirtualizedComboboxStoreOptions = ComboboxDropdownOptions & {
  /** On unless `false`: the arrow keys go from the last option to the first and back. */
  loop?: MaybeAccessor<boolean | undefined>;
  /** How many options there are, on the page or not. */
  totalOptionsCount: MaybeAccessor<number>;
  /** Whether the option at an index is disabled. None is unless given. */
  isOptionDisabled?: (index: number) => boolean;
  /** The `id` of the option at an index, which the target names as the selected one. */
  getOptionId: (index: number) => string | null;
  /** The index the app holds, `-1` for none. */
  selectedOptionIndex: MaybeAccessor<number>;
  /** Called with the index to hold. Scroll to it here. */
  setSelectedOptionIndex: (index: number) => void;
  /** The index of the option of the current value, where the arrow keys start when they open the dropdown. They start at index 0 when it is `-1` or not given, and select nothing when the option there is disabled. */
  activeOptionIndex?: MaybeAccessor<number | undefined>;
  /** Called with the selected index when Enter or `clickSelectedOption` submits it. A press on an option calls `onOptionSubmit` of `Combobox` instead. */
  onSelectedOptionSubmit: (index: number) => void;
};

const nothingListed: VirtualizedComboboxStoreOptions = {
  totalOptionsCount: 0,
  getOptionId: () => null,
  selectedOptionIndex: noOption,
  setSelectedOptionIndex: () => {},
  onSelectedOptionSubmit: () => {},
};

const now = <T>(value: MaybeAccessor<T>): T => untrack(() => latest(() => access(value)));

/**
 * The store of a `Combobox` whose options are not all on the page, such as a long list that renders
 * the rows in view. The app holds the selected index and marks the option with `selected`.
 * @public
 */
export function createVirtualizedCombobox(
  options: VirtualizedComboboxStoreOptions = nothingListed,
): ComboboxStore {
  const afterTheUpdate = createWaitsForTheUpdate();
  const { list: _, ...around } = createStoreAroundTheOptions(options, afterTheUpdate);
  const isDisabled = (index: number) => untrack(() => options.isOptionDisabled?.(index)) ?? false;
  const listed = () => ({ total: now(options.totalOptionsCount), isDisabled });
  const loops = () => now(options.loop) ?? true;
  let asked: { readonly index: number; readonly insteadOf: number } | undefined;
  createEffect(
    () => access(options.selectedOptionIndex),
    () => {
      asked = undefined;
    },
  );
  const getSelectedOptionIndex = () => {
    const held = now(options.selectedOptionIndex);
    return asked?.insteadOf === held ? asked.index : held;
  };
  const ask = (index: number) => {
    const asks = { index, insteadOf: now(options.selectedOptionIndex) };
    asked = asks;
    options.setSelectedOptionIndex(index);
    afterTheUpdate(() => {
      if (asked === asks) asked = undefined;
    });
  };

  const idAt = (index: number, total: number) =>
    index >= 0 && index < total ? options.getOptionId(index) : null;

  const selectOption = (index: number): string | null => {
    const { total } = listed();
    if (total === 0) {
      ask(noOption);
      return null;
    }
    const place = listedIndex(index, total);
    if (isDisabled(place)) return null;
    ask(place);
    return options.getOptionId(place);
  };

  return rendersPartOfItsOptions({
    ...around,
    selectedOptionIndex: () => access(options.selectedOptionIndex),
    getSelectedOptionIndex,
    selectedOptionId: () =>
      idAt(access(options.selectedOptionIndex), access(options.totalOptionsCount)),
    getSelectedOptionId: () => untrack(() => idAt(getSelectedOptionIndex(), listed().total)),
    selectOption,
    selectActiveOption: () => selectOption(Math.max(now(options.activeOptionIndex) ?? 0, 0)),
    selectFirstOption: () => selectOption(firstIndex(listed())),
    selectLastOption: () => selectOption(lastIndex(listed())),
    selectNextOption: () => selectOption(nextIndex(getSelectedOptionIndex(), listed(), loops())),
    selectPreviousOption: () =>
      selectOption(previousIndex(getSelectedOptionIndex(), listed(), loops())),
    resetSelectedOption: () => ask(noOption),
    clickSelectedOption: () => {
      const index = getSelectedOptionIndex();
      const inRange = index >= 0 && index < listed().total;
      if (inRange && !isDisabled(index)) options.onSelectedOptionSubmit(index);
    },
    updateSelectedOptionIndex: (target) => {
      const index = target === "active" ? now(options.activeOptionIndex) : target;
      if (typeof index === "number") ask(index);
    },
  });
}
