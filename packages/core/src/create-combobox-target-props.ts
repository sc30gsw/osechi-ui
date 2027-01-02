import type { JSX } from "@solidjs/web";
import { latest, merge, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import {
  type ComboboxKeyAction,
  type ComboboxTargetType,
  keyActionOf,
} from "#/src/combobox-states.ts";
import { createTypedSearch } from "#/src/combobox-typed.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import { usePopover } from "#/src/popover-context.ts";

/** @public */
export type ComboboxTargetOptions<Target extends HTMLElement = HTMLElement> = {
  /** Enter submits the selected option of an open dropdown. Otherwise `input` leaves Enter and Space to the field, and a `button` opens on Enter, toggles on Space, goes to the first and the last option on Home and End, opens and selects the option whose text starts with the letters typed, and takes the focus when it is clicked. Within half a second of a letter, Space is part of the text. The letters select nothing in a `createVirtualizedCombobox` store. `input` unless given. */
  readonly targetType?: ComboboxTargetType;
  /** Writes `aria-haspopup`, `aria-controls`, `aria-activedescendant`, `autocomplete`, `data-expanded` and `data-osechi-stop-propagation`. The hook writes none of them unless `true`; the parts do unless `false`. */
  readonly withAriaAttributes?: boolean;
  /** Answers the arrow keys, Enter and Escape, and on a `button` Space, Home, End and letters. The hook answers none unless `true`; the parts do unless `false`. */
  readonly withKeyboardNavigation?: boolean;
  /** Also gives it the role `combobox` and `aria-expanded`, and an `input` that is not read-only `aria-autocomplete`, with `withAriaAttributes`. A `combobox` takes no name from its text, so give a `button` an `aria-label`. The hook gives none of them unless `true`; the parts do unless `false`. */
  readonly withExpandedAttribute?: boolean;
  /** Whether the field takes no text, so that it has no `aria-autocomplete`. Its keys still open the dropdown; `readOnly` of `Combobox` stops them. */
  readonly readOnly?: boolean;
  /** Called before the key is answered. */
  readonly onKeyDown?: JSX.EventHandlerUnion<Target, KeyboardEvent> | undefined;
  /** Called on a click, after a `button` has taken the focus. */
  readonly onClick?: JSX.EventHandlerUnion<Target, MouseEvent> | undefined;
  /** The `autocomplete` of the field, written with `withAriaAttributes`. */
  readonly autocomplete?: string;
};

/** @public */
export type ComboboxTargetAttributes = {
  readonly role: "combobox" | undefined;
  readonly "aria-haspopup": "listbox" | undefined;
  readonly "aria-expanded": "true" | "false" | undefined;
  readonly "aria-controls": string | undefined;
  readonly "aria-autocomplete": "list" | undefined;
  readonly "aria-activedescendant": string | undefined;
  readonly autocomplete: string | undefined;
  readonly "data-expanded": "true" | undefined;
  readonly "data-osechi-stop-propagation": "true" | undefined;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
};

const lateEnterOfAnInputMethod = 229;

export function endsAComposition(event: KeyboardEvent): boolean {
  return Reflect.get(event, "keyCode") === lateEnterOfAnInputMethod;
}

function isALetter({ key, ctrlKey, metaKey, altKey }: KeyboardEvent): boolean {
  return key.length === 1 && !ctrlKey && !metaKey && !altKey;
}

/**
 * The attributes and handlers of an element that opens a `Combobox` and moves through its options.
 * Call it in a component inside `Combobox`, and spread what it gives.
 * @public
 */
export function createComboboxTargetProps<Target extends HTMLElement = HTMLElement>(
  options: ComboboxTargetOptions<Target>,
): ComboboxTargetAttributes {
  const { store, readOnly } = useCombobox("createComboboxTargetProps");
  const popover = usePopover("createComboboxTargetProps");
  const targetType = (): ComboboxTargetType =>
    options.targetType === "button" ? "button" : "input";
  const opened = () => store.dropdownOpened();
  const isShown = () => opened() && !popover.look.disabled;
  const typed = createTypedSearch(store);

  const act = (action: ComboboxKeyAction, event: KeyboardEvent) => {
    switch (action) {
      case "open-and-select":
        store.openDropdown("keyboard");
        store.selectActiveOption();
        store.updateSelectedOptionIndex("selected", { scrollIntoView: true });
        return;
      case "select-next":
        store.selectNextOption();
        return;
      case "select-previous":
        store.selectPreviousOption();
        return;
      case "select-first":
        store.selectFirstOption();
        return;
      case "select-last":
        store.selectLastOption();
        return;
      case "click-selected":
        store.clickSelectedOption();
        return;
      case "open":
        store.openDropdown("keyboard");
        return;
      case "toggle":
        store.toggleDropdown("keyboard");
        return;
      case "close": {
        const { target } = event;
        const inTheDropdown =
          target instanceof Node && untrack(popover.floating.dropdown)?.contains(target) === true;
        if (inTheDropdown || !untrack(() => latest(opened))) return;
        answerEscape(event);
        store.closeDropdown("keyboard");
        return;
      }
      default: {
        const exhaustive: never = action;
        return exhaustive;
      }
    }
  };

  const answerKey = (event: KeyboardEvent) => {
    const { navigates, ...at } = untrack(() => ({
      navigates: options.withKeyboardNavigation === true && !readOnly() && !popover.look.disabled,
      opened: latest(opened),
      selectedIndex: store.getSelectedOptionIndex(),
      targetType: targetType(),
      isTyping: typed.isTyping(),
    }));
    if (!navigates || event.isComposing) return;
    const action = keyActionOf(event, at);
    if (action === undefined) {
      if (at.targetType !== "button" || !isALetter(event)) return;
      event.preventDefault();
      typed.type(event.key);
      return;
    }
    if (event.key === "Enter" && endsAComposition(event)) return;
    if (action !== "close") event.preventDefault();
    act(action, event);
  };

  const withAria =
    <Value>(value: () => Value | undefined) =>
    () =>
      options.withAriaAttributes === true ? value() : undefined;
  const whileOpen = withAria(() => (isShown() ? ("true" as const) : undefined));
  const attributes = {
    role: withAria(() => (options.withExpandedAttribute ? ("combobox" as const) : undefined)),
    "aria-haspopup": withAria(() => "listbox" as const),
    "aria-expanded": withAria(() => {
      if (!options.withExpandedAttribute) return undefined;
      return isShown() && store.listId() ? ("true" as const) : ("false" as const);
    }),
    "aria-controls": withAria(() => (isShown() ? (store.listId() ?? undefined) : undefined)),
    "aria-autocomplete": withAria(() =>
      options.withExpandedAttribute && targetType() === "input" && !options.readOnly
        ? ("list" as const)
        : undefined,
    ),
    "aria-activedescendant": withAria(() =>
      isShown() ? (store.selectedOptionId() ?? undefined) : undefined,
    ),
    autocomplete: withAria(() => options.autocomplete),
    "data-expanded": whileOpen,
    "data-osechi-stop-propagation": whileOpen,
  };

  return merge(
    Object.defineProperties(
      {},
      Object.fromEntries(
        Object.entries(attributes).map(([key, get]) => [key, { enumerable: true, get }] as const),
      ),
    ) as Omit<ComboboxTargetAttributes, "onKeyDown" | "onClick">,
    {
      onKeyDown: (event: KeyboardEvent) => {
        callHandler(
          untrack(() => options.onKeyDown),
          event,
        );
        answerKey(event);
      },
      onClick: (event: MouseEvent) => {
        const { currentTarget } = event;
        if (untrack(targetType) === "button" && currentTarget instanceof HTMLElement) {
          currentTarget.focus();
        }
        callHandler(
          untrack(() => options.onClick),
          event,
        );
      },
    },
  ) as ComboboxTargetAttributes;
}
