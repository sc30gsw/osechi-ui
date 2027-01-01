import { type Accessor, merge, untrack } from "solid-js";
import {
  type CalendarController,
  createCalendar,
  type CreateCalendarOptions,
} from "#/src/create-calendar.ts";
import { asPress, createStagedValue, withPress } from "#/src/internal-staged-value.ts";
import { toDateString } from "#/src/to-date-string.ts";
import type { CalendarLevel, DateStringValue } from "#/src/types.ts";

type ReadOnce<Value> = Value;

export type CreatePickerInputOptions = CreateCalendarOptions & {
  /** While it reads anything but `undefined`, the app holds whether the dropdown is open: opening and closing then only call `onDropdownOpenedChange`. */
  dropdownOpened?: Accessor<boolean | undefined>;
  /** Whether the dropdown is open at first while `dropdownOpened` is not given. */
  defaultDropdownOpened?: ReadOnce<boolean>;
  /** Called with whether the dropdown is to be open. */
  onDropdownOpenedChange?: (opened: boolean) => void;
};

/** What a mounted picker input tells its controller. */
export type RegisteredPickerInput = {
  /** The first date picked, or the `defaultDate` of the input, or `null`. */
  readonly valueDate: DateStringValue | null;
  /** The date to show with neither a value nor a `defaultDate`. */
  readonly fallbackDate: DateStringValue;
  /** Whether the input is disabled or read only, so that its dropdown stays closed. */
  readonly disabled: boolean;
};

export type PickerInputController = CalendarController & {
  /** Whether the dropdown is open. A disabled or read-only input shows none all the same. */
  readonly isDropdownOpened: Accessor<boolean>;
  /** Opens the dropdown on the page of the value, or of `defaultDate`, or of today, and at `defaultLevel`. It does nothing while the dropdown is open or the input is disabled or read only. */
  readonly openDropdown: () => void;
  /** Closes the dropdown. The input then empties a range that has a start and no end, as when the user closes it. */
  readonly closeDropdown: () => void;
  /** Opens a closed dropdown and closes an open one. */
  readonly toggleDropdown: () => void;
  /** Opens the dropdown with `true` and closes it with `false`. */
  readonly setDropdownOpened: (opened: boolean) => void;
  /** The input calls it with its settings once it is there, and what it returns when it leaves. An app does not. */
  readonly registerPickerInput: (input: RegisteredPickerInput) => () => void;
};

export function createPickerInput(
  options: CreatePickerInputOptions,
  firstLevel: CalendarLevel,
): PickerInputController {
  const levelAtFirst = () => untrack(() => options.defaultLevel) ?? firstLevel;
  const calendar = createCalendar(
    merge(options, {
      get defaultLevel() {
        return levelAtFirst();
      },
    }),
  );
  const opened = createStagedValue<boolean>({
    value: () => options.dropdownOpened?.(),
    defaultValue: () => options.defaultDropdownOpened,
    finalValue: false,
    onChange: (next) => options.onDropdownOpenedChange?.(next),
  });
  const inputs = new Set<RegisteredPickerInput>();
  const input = () => [...inputs].at(-1);
  let showsTheValue = false;
  const goToTheValue = (isPress = false) => {
    const setDate = asPress(calendar.setDate, isPress);
    const setLevel = asPress(calendar.setLevel, isPress);
    const heldDate = options.date?.();
    const heldLevel = options.level?.();
    if (heldDate === undefined) {
      const date =
        input()?.valueDate ?? toDateString(options.defaultDate) ?? input()?.fallbackDate ?? null;
      if (date !== null && date !== calendar.getDate()) setDate(date);
    }
    if (heldLevel === undefined && calendar.getLevel() !== levelAtFirst()) {
      setLevel(levelAtFirst());
    }
  };
  const openDropdown = (isPress = false) =>
    untrack(() => {
      if (opened.latest() || input()?.disabled) return;
      goToTheValue(isPress);
      showsTheValue = true;
      asPress(opened.ask, isPress)(true);
    });
  const closeDropdown = (isPress = false) => {
    if (!opened.latest()) return;
    showsTheValue = false;
    asPress(opened.ask, isPress)(false);
  };
  const setDropdownOpened = withPress<boolean>((next, isPress) =>
    next ? openDropdown(isPress) : closeDropdown(isPress),
  );
  return {
    ...calendar,
    isDropdownOpened: opened.value,
    openDropdown: () => openDropdown(),
    closeDropdown: () => closeDropdown(),
    setDropdownOpened,
    toggleDropdown: () => setDropdownOpened(!opened.latest()),
    registerCalendar: (drawn) => {
      const leave = calendar.registerCalendar(drawn);
      if (!showsTheValue) untrack(() => goToTheValue());
      showsTheValue = false;
      return leave;
    },
    registerPickerInput: (given) => {
      inputs.add(given);
      return () => {
        inputs.delete(given);
      };
    },
  };
}
