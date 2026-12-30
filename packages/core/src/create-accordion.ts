import { type Accessor, latest } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import {
  type AccordionState,
  createAccordionState,
  type OpenValue,
  openListOf,
} from "#/src/create-accordion-state.ts";

/** @public */
export type AccordionValue<Multiple extends boolean = false> = Multiple extends true
  ? string[]
  : string | null;

/** @public */
export type AccordionOptions<Multiple extends boolean = false> = {
  /** Lets any number of items be open, the value then listing theirs; otherwise the value is the open item's, or `null`. */
  multiple?: Multiple;
  /** The value. While it is given, the app keeps it and `onChange` asks it for each change. */
  value?: MaybeAccessor<AccordionValue<Multiple> | undefined>;
  /** The value at the start when no `value` is given. */
  defaultValue?: AccordionValue<Multiple>;
  /** Called with the value at each change, by the user or by a command. */
  onChange?: (value: AccordionValue<Multiple>) => void;
  /** With one item open at most, keeps the open item open: a press on it, `collapse`, `toggle` and `collapseAll` leave it. Ignored with `multiple`. */
  disableCollapse?: MaybeAccessor<boolean | undefined>;
};

/** @public */
export type AccordionController<Multiple extends boolean = false> = {
  readonly multiple: Multiple;
  readonly disableCollapse: Accessor<boolean>;
  /** The open items when `multiple` is set, else the open item or `null`. While a change loads the page, it is ahead of the page. */
  readonly value: Accessor<AccordionValue<Multiple>>;
  /** The same value as it is at the call, before the page has updated and without being tracked. */
  readonly getValue: () => AccordionValue<Multiple>;
  /** Asks for a value as it is, `disableCollapse` or not. */
  readonly setValue: (value: AccordionValue<Multiple>) => void;
  readonly toggle: (item: string) => void;
  /** Opens an item. Without `multiple` it closes the one that was open. */
  readonly expand: (item: string) => void;
  readonly collapse: (item: string) => void;
  /** Opens every item on the page, those with a disabled control too, and keeps the others that are open. Does nothing without `multiple`. */
  readonly expandAll: () => void;
  readonly collapseAll: () => void;
  readonly isExpanded: (item: string) => boolean;
  /** The open items at the call as a list, with `multiple` or without, before the page has updated and without being tracked. */
  readonly getExpandedItems: () => string[];
  /** The `value` of each `Accordion.Item` on the page, in the order they came, without being tracked. */
  readonly getItems: () => string[];
};

export type AnyAccordionController =
  | AccordionController
  | AccordionController<true>
  | AccordionController<boolean>;

const states = new WeakMap<object, AccordionState>();

export function stateOf(controller: AnyAccordionController): AccordionState {
  const state = states.get(controller);
  if (state === undefined) {
    throw new Error(
      "Give Accordion the controller that createAccordion returned, not a copy of it.",
    );
  }
  return state;
}

/**
 * Holds which items of an `Accordion` are open. Give what it returns to an `Accordion` as
 * `controller`, so that code outside it can open and close the items. The `Accordion` then takes no
 * `multiple`, `value`, `defaultValue`, `onChange` or `disableCollapse` of its own. A command called
 * after another one builds on it.
 *
 * ```tsx
 * const questions = createAccordion({ multiple: true });
 * return (
 *   <>
 *     <Button onClick={questions.expandAll}>Open all</Button>
 *     <Accordion controller={questions}>…</Accordion>
 *   </>
 * );
 * ```
 * @public
 */
export function createAccordion<Multiple extends boolean = false>(
  options: AccordionOptions<Multiple> = {},
): AccordionController<NoInfer<Multiple>> {
  const state = createAccordionState({
    multiple: options.multiple,
    get value() {
      return access<OpenValue | undefined>(options.value);
    },
    get defaultValue() {
      return options.defaultValue;
    },
    onChange: (value) => options.onChange?.(value as AccordionValue<Multiple>),
    get disableCollapse() {
      return access(options.disableCollapse);
    },
  });
  const valueOf = (value: OpenValue) => value as AccordionValue<Multiple>;
  const open = () => openListOf(state.newest());
  const show = (items: readonly string[]) => {
    const shown = new Set(open());
    const changes = shown.symmetricDifference(new Set(items)).size > 0;
    if (changes && state.accepts(items)) state.askForItems(items);
  };
  const withOpen = (items: readonly string[]) => [...new Set([...open(), ...items])];
  const expand = (item: string) => show(options.multiple ? withOpen([item]) : [item]);
  const collapse = (item: string) => show(open().filter((each) => each !== item));
  const controller = {
    multiple: (options.multiple === true) as Multiple,
    disableCollapse: state.disableCollapse,
    value: () => valueOf(latest(state.value)),
    getValue: () => valueOf(state.newest()),
    setValue: (value) => state.ask(value),
    toggle: (item) => (open().includes(item) ? collapse(item) : expand(item)),
    expand,
    collapse,
    expandAll: () => {
      if (options.multiple) show(withOpen(state.items()));
    },
    collapseAll: () => show([]),
    isExpanded: (item) => openListOf(latest(state.value)).includes(item),
    getExpandedItems: open,
    getItems: state.items,
  } satisfies AccordionController<Multiple>;
  states.set(controller, state);
  return controller;
}
