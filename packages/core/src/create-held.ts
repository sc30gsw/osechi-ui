import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, latest } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";

type HeldOptions<Value> = {
  readonly value: () => Value | undefined;
  readonly defaultValue: () => Value | undefined;
  readonly finalValue: Value;
  readonly onChange: (next: Value) => void;
};

export type Held<Value> = {
  readonly shown: Accessor<Value>;
  readonly now: () => Value;
  readonly ask: (next: Value) => void;
};

export function createHeld<Value>(options: HeldOptions<Value>): Held<Value> {
  const [value, ask] = createUncontrolled<Value>(options);
  const held = createAskedValue(value, ask);
  return { shown: () => latest(value), now: held.now, ask: held.ask };
}

export type SearchTextOptions = {
  /** The text in the field. While it is given, the app keeps it and `onSearchChange` asks for each change. */
  searchValue?: MaybeAccessor<string | undefined>;
  /** The text the field starts with when no `searchValue` is given. */
  defaultSearchValue?: string;
  /** Called with the text of the field each time it changes. */
  onSearchChange?: (value: string) => void;
};

export type SearchText = {
  /** The text in the field. */
  readonly search: Accessor<string>;
  /** The same text as it is at the call, before the page has updated and without being tracked. */
  getSearch: () => string;
  /** Writes the text in the field, as typing does, and calls `onSearchChange` when it is another. */
  setSearch: (search: string) => void;
};

export function createSearchText(options: SearchTextOptions): SearchText {
  const text = createHeld<string>({
    value: () => access(options.searchValue),
    defaultValue: () => options.defaultSearchValue,
    finalValue: "",
    onChange: (next) => options.onSearchChange?.(next),
  });
  return {
    search: text.shown,
    getSearch: text.now,
    setSearch: (next) => {
      if (next !== text.now()) text.ask(next);
    },
  };
}
