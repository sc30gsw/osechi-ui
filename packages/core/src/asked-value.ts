import { type Accessor, createMemo, createSignal, latest, untrack } from "solid-js";

type Asked<T> = { readonly value: T };

export function createAskedValue<T>(value: Accessor<T>, set: (next: T) => void) {
  let asked: Asked<T> | undefined;
  const [round, setRound] = createSignal<Asked<T> | undefined>(undefined);
  const answered = createMemo(round);
  const waits = () => asked !== undefined && untrack(() => latest(answered)) !== asked;
  return {
    answered,
    waits,
    now: () => untrack(() => (asked !== undefined && waits() ? asked.value : latest(value))),
    ask: (next: T) => {
      asked = { value: next };
      setRound(asked);
      set(next);
    },
  };
}
