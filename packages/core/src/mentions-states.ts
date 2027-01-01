type Entry = { readonly value: string; readonly caret: number; readonly caretBefore: number };

export type History = {
  readonly entries: readonly Entry[];
  readonly at: number;
  readonly typedAt: number | undefined;
};

export type HistoryStep = { readonly value: string; readonly caret: number };

const mostEntries = 100;
const oneRun = 400;

export const historyFrom = (value: string, caret: number): History => ({
  entries: [{ value, caret, caretBefore: caret }],
  at: 0,
  typedAt: undefined,
});

export function onceRemembered(history: History, entry: Entry, typedAt?: number): History {
  const { entries, at } = history;
  const current = entries[at];
  if (current?.value === entry.value) return history;
  const isSameRun =
    typedAt !== undefined && history.typedAt !== undefined && typedAt - history.typedAt < oneRun;
  if (!isSameRun) {
    const kept = [...entries.slice(0, at + 1), entry].slice(-mostEntries);
    return { entries: kept, at: kept.length - 1, typedAt };
  }
  const before = entries.slice(0, at);
  if (before.at(-1)?.value === entry.value) {
    return { entries: before, at: at - 1, typedAt: undefined };
  }
  const caretBefore = current?.caretBefore ?? entry.caretBefore;
  return { entries: [...before, { ...entry, caretBefore }], at, typedAt };
}

export function onceCaughtUp(history: History, value: string, caret: number): History {
  return onceRemembered(history, { value, caret, caretBefore: caret });
}

export function stepIn(
  { entries, at }: History,
  way: "undo" | "redo",
): (HistoryStep & { readonly history: History }) | undefined {
  const to = way === "undo" ? at - 1 : at + 1;
  const entry = entries[to];
  if (to < 0 || entry === undefined) return undefined;
  return {
    value: entry.value,
    caret: way === "undo" ? (entries[at]?.caretBefore ?? entry.caret) : entry.caret,
    history: { entries, at: to, typedAt: undefined },
  };
}
