import { insert, render } from "@solidjs/web";
import { createComponent, createMemo, Loading, NotReadyError, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Page = Pick<PrimitiveBrowserEnv, "mount" | "flush">;

export function lateOptions({ flush }: Pick<Page, "flush">) {
  const { promise, resolve } = Promise.withResolvers<void>();
  return {
    late: <T>(value: T) => createMemo(() => promise.then(() => value)),
    load: async (read: () => unknown) => {
      resolve();
      await expect.poll(() => (flush(), isLoaded(read))).toBe(true);
    },
  };
}

/** `waiting` belongs in what a page shows: from its second value on, the page keeps the old one until `load`. */
export function heldUpdates({ flush }: Pick<Page, "flush">) {
  const gates: (() => void)[] = [];
  return {
    waiting: <T>(read: () => T) => {
      const state = { reads: 0 };
      return createMemo((): T | Promise<T> => {
        const value = read();
        state.reads += 1;
        if (state.reads === 1) return value;
        const { promise, resolve } = Promise.withResolvers<void>();
        gates.push(resolve);
        return promise.then(() => value);
      });
    },
    load: async () => {
      while (gates.length > 0) {
        for (const open of gates.splice(0)) open();
        await new Promise((settled) => {
          setTimeout(settled, 0);
        });
        flush();
      }
    },
  };
}

function isLoaded(read: () => unknown): boolean {
  try {
    read();
  } catch (error) {
    if (error instanceof NotReadyError) return false;
    throw error;
  }
  return true;
}

export function pageThatWaits({ mount }: Pick<Page, "mount">, body: () => () => string) {
  const host = document.createElement("div");
  const page = { bodies: 0 };
  const Waiting = () => {
    page.bodies += 1;
    const read = body();
    const shown = document.createElement("p");
    insert(shown, read);
    return shown;
  };
  mount(() =>
    onCleanup(
      render(
        () =>
          createComponent(Loading, {
            fallback: "loading",
            get children() {
              return createComponent(Waiting, {});
            },
          }),
        host,
      ),
    ),
  );
  return { text: () => host.textContent, bodies: () => page.bodies };
}
