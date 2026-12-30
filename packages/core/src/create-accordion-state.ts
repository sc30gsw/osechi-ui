import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, untrack } from "solid-js";
import { acceptsTheRequest } from "#/src/accordion-request.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import { landUserPress } from "#/src/shown-value.ts";

export type OpenValue = string | null | readonly string[];

export type AccordionStateOptions = {
  readonly multiple?: boolean;
  readonly value?: OpenValue;
  readonly defaultValue?: OpenValue;
  readonly onChange?: (value: OpenValue) => void;
  readonly disableCollapse?: boolean;
};

export type AccordionState = {
  readonly multiple: Accessor<boolean>;
  readonly disableCollapse: Accessor<boolean>;
  readonly controlled: Accessor<boolean>;
  readonly value: Accessor<OpenValue>;
  readonly newest: () => OpenValue;
  readonly answered: Accessor<unknown>;
  readonly ask: (value: OpenValue) => void;
  readonly accepts: (open: readonly string[]) => boolean;
  readonly askForItems: (open: readonly string[]) => void;
  readonly askForItemsOnceSettled: (open: readonly string[]) => void;
  readonly items: () => string[];
  readonly addItem: (item: string) => () => void;
};

export function openListOf(value: OpenValue): string[] {
  if (value === null) return [];
  return typeof value === "string" ? [value] : [...value];
}

export function createAccordionState(options: AccordionStateOptions): AccordionState {
  const multiple = () => options.multiple === true;
  const disableCollapse = () => options.disableCollapse === true;
  let settled = false;
  const [value, setValue, controlled] = createUncontrolled<OpenValue>({
    value: () => options.value,
    defaultValue: () => options.defaultValue,
    finalValue: () => (multiple() ? [] : null),
    onChange: (next) => {
      if (settled) {
        settled = false;
        landUserPress();
      }
      options.onChange?.(next);
    },
  });
  const { now, ask, answered } = createAskedValue(value, setValue);
  const mounted = new Set<{ readonly item: string }>();
  const askForItems = (open: readonly string[]) => {
    const newest = openListOf(now());
    const changes = open.length !== newest.length || open.some((item) => !newest.includes(item));
    if (changes) ask(untrack(multiple) ? open : (open.at(-1) ?? null));
  };
  return {
    multiple,
    disableCollapse,
    controlled,
    value,
    newest: now,
    answered,
    ask,
    accepts: (open) =>
      untrack(() => acceptsTheRequest(openListOf(now()), open, multiple(), disableCollapse())),
    askForItems,
    askForItemsOnceSettled: (open) => {
      settled = true;
      try {
        askForItems(open);
      } finally {
        settled = false;
      }
    },
    items: () => [...new Set([...mounted].map(({ item }) => item))],
    addItem: (item) => {
      const place = { item };
      mounted.add(place);
      return () => mounted.delete(place);
    },
  };
}
