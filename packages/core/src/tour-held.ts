import { type Accessor, createSignal } from "solid-js";

export type Held<Value> = {
  readonly all: Accessor<readonly Value[]>;
  readonly last: Accessor<Value | undefined>;
  readonly add: (value: Value) => () => void;
};

export function createHeld<Value>(): Held<Value> {
  const [entries, setEntries] = createSignal<readonly { readonly value: Value }[]>([], {
    ownedWrite: true,
  });
  return {
    all: () => entries().map(({ value }) => value),
    last: () => entries().at(-1)?.value,
    add: (value) => {
      const entry = { value };
      setEntries((held) => [...held, entry]);
      return () => {
        setEntries((held) => held.filter((other) => other !== entry));
      };
    },
  };
}
