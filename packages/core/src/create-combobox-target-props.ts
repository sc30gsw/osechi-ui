import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, latest, merge, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { useCombobox } from "#/src/combobox-context.ts";
import {
  type ComboboxKeyAction,
  type ComboboxTargetType,
  keyActionOf,
} from "#/src/combobox-states.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import { usePopover } from "#/src/popover-context.ts";

/** @public */
export type ComboboxTargetOptions<Target extends HTMLElement = HTMLElement> = {
  /** `input` leaves Enter and Space to the field. A `button` opens on Enter, toggles on Space and takes the focus when it is clicked. `input` unless given. */
  readonly targetType?: ComboboxTargetType;
  /** Writes `aria-haspopup`, `aria-controls`, `aria-activedescendant`, `autocomplete`, `data-expanded` and `data-osechi-stop-propagation`. The hook writes none of them unless `true`; the parts do unless `false`. */
  readonly withAriaAttributes?: boolean;
  /** Answers the arrow keys, Enter, Space and Escape. The hook answers none unless `true`; the parts do unless `false`. */
  readonly withKeyboardNavigation?: boolean;
  /** Also gives it the role `combobox` and `aria-expanded`, with `withAriaAttributes`. Set it for a button: `aria-activedescendant`, which names the selected option, is not valid on the role `button`. */
  readonly withExpandedAttribute?: boolean;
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
  readonly "aria-activedescendant": string | undefined;
  readonly autocomplete: string | undefined;
  readonly "data-expanded": "true" | undefined;
  readonly "data-osechi-stop-propagation": "true" | undefined;
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
};

const lateEnterOfAnInputMethod = 229;

function endsAComposition(event: KeyboardEvent): boolean {
  return Reflect.get(event, "keyCode") === lateEnterOfAnInputMethod;
}

/**
 * The attributes and handlers of an element that opens a `Combobox` and moves through its options.
 * `Combobox.Target`, `Combobox.EventsTarget` and `Combobox.Search` use it. Call it in a component
 * inside `Combobox`, and spread what it gives.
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
  const closings = createMemo<number>((count = 0) => (opened() ? count : count + 1));
  const [named, setNamed] = createSignal<
    { readonly option: string | null; readonly closings: number } | undefined
  >(undefined, { ownedWrite: true });

  const name = (option: string | null) =>
    setNamed({ option, closings: untrack(() => latest(closings)) });
  const namedOption = () => {
    const last = latest(named);
    return isShown() && last?.closings === closings() ? (last.option ?? undefined) : undefined;
  };

  const act = (action: ComboboxKeyAction, event: KeyboardEvent) => {
    switch (action) {
      case "open-and-select":
        store.openDropdown("keyboard");
        name(store.selectActiveOption());
        store.updateSelectedOptionIndex("selected", { scrollIntoView: true });
        return;
      case "select-next":
        name(store.selectNextOption());
        return;
      case "select-previous":
        name(store.selectPreviousOption());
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
      navigates: options.withKeyboardNavigation === true && !readOnly(),
      opened: latest(opened),
      selectedIndex: store.getSelectedOptionIndex(),
      targetType: targetType(),
    }));
    if (!navigates || event.isComposing) return;
    const action = keyActionOf(event, at);
    if (action === undefined) return;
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
      return isShown() && store.listId() !== null ? ("true" as const) : ("false" as const);
    }),
    "aria-controls": withAria(() => (isShown() ? (store.listId() ?? undefined) : undefined)),
    "aria-activedescendant": withAria(namedOption),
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
