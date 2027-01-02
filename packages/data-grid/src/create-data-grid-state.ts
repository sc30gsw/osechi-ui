import {
  createDebouncedCallback,
  createWindowEvent,
  readLocalStorageValue,
  writeLocalStorageValue,
} from "@osechi/core/authoring";
import { createEffect, createMemo } from "solid-js";
import { isRecord, restoreState, type SavedState } from "#/src/internal-saved-state.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridPersistableState, DataGridStateOptions } from "#/src/types.ts";

type Kept = { readonly key: string; readonly state: SavedState; readonly text: string };

const quietTime = 300;

function savedUnder(key: string): SavedState {
  const saved = readLocalStorageValue<unknown>({ key });
  return isRecord(saved) ? saved : {};
}

/**
 * Keeps parts of a grid's state in `localStorage`, and gives them back when the page is opened again.
 *
 * What is stored comes in after the first render, which therefore is the same as the server's. A
 * change is stored once none has come for 300 milliseconds, and at once when the component or the
 * page goes away. State that the app holds, such as `sorting` given to `createDataGrid`, comes back
 * through its callback. A stored value of another shape is passed over.
 *
 * ```tsx
 * const store = createDataGrid({ data: people, columns });
 * createDataGridState({
 *   store,
 *   stateStorageKey: "people",
 *   persistedState: ["sorting", "columnSizing"],
 * });
 * return <DataGrid store={store} />;
 * ```
 */
export function createDataGridState<Data extends RowData>(
  options: DataGridStateOptions<Data>,
): void {
  const names = createMemo((): readonly DataGridPersistableState[] => [
    ...(options.persistedState ?? []),
  ]);
  const table = () => options.store.table;
  const place = createMemo(() => (names().length > 0 && options.stateStorageKey) || undefined);
  const kept = createMemo((): Kept | undefined => {
    const key = place();
    if (key === undefined) return undefined;
    const state = Object.fromEntries(names().map((name) => [name, table().atoms[name].get()]));
    return { key, state, text: JSON.stringify(state) };
  });
  const save = createDebouncedCallback(
    (now: Kept) =>
      writeLocalStorageValue({ key: now.key, value: { ...savedUnder(now.key), ...now.state } }),
    { delay: quietTime, flushOnUnmount: true },
  );
  let restored = new Set<string>();
  createEffect(
    () => ({ key: place(), names: names(), table: table() }),
    (now, before) => {
      save.flush();
      const { key } = now;
      const isSame = before?.key === key && before?.table === now.table;
      restored = new Set(isSame ? now.names.filter((name) => restored.has(name)) : []);
      if (key === undefined) return undefined;
      let isHere = true;
      const soon = (restore: () => void) => {
        queueMicrotask(() => {
          if (isHere) restore();
        });
      };
      soon(() => {
        const saved = savedUnder(key);
        const restore = (name: DataGridPersistableState) => {
          restored.add(name);
          restoreState[name](now.table, saved[name]);
        };
        const missing = now.names.filter((name) => !restored.has(name));
        for (const name of missing) if (name !== "pagination") restore(name);
        if (missing.includes("pagination")) soon(() => restore("pagination"));
      });
      return () => {
        isHere = false;
      };
    },
  );
  createEffect(kept, (now, before) => {
    if (!now || now.key !== before?.key || now.text === before.text) return;
    const back = Object.entries(now.state).filter(([name]) => restored.has(name));
    if (back.length > 0) save({ ...now, state: Object.fromEntries(back) });
  });
  createWindowEvent("pagehide", save.flush);
}
