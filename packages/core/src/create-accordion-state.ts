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
  readonly ask: (value: OpenValue) => void;
  readonly askOnceSettled: (value: OpenValue) => void;
  readonly askForItems: (open: readonly string[]) => void;
  readonly accepts: (open: readonly string[]) => boolean;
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
  const { now, ask } = createAskedValue(value, setValue);
  const mounted = new Set<{ readonly item: string }>();
  const accepts = (open: readonly string[]) =>
    acceptsTheRequest(openListOf(now()), open, multiple(), disableCollapse());
  return {
    multiple,
    disableCollapse,
    controlled,
    value,
    newest: now,
    ask,
    askOnceSettled: (next) => {
      settled = true;
      try {
        ask(next);
      } finally {
        settled = false;
      }
    },
    askForItems: (open) =>
      untrack(() => {
        if (accepts(open)) ask(multiple() ? open : (open[0] ?? null));
      }),
    accepts,
    items: () => [...new Set([...mounted].map(({ item }) => item))],
    addItem: (item) => {
      const place = { item };
      mounted.add(place);
      return () => mounted.delete(place);
    },
  };
}
