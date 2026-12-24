import { insert, render } from "@solidjs/web";
import { createComponent, createMemo, Loading, NotReadyError, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Page = Pick<PrimitiveBrowserEnv, "mount" | "flush">;

/** Options that load together, once `load` is called. `late` belongs in a component or a `mount`. */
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

function isLoaded(read: () => unknown): boolean {
  try {
    read();
  } catch (error) {
    if (error instanceof NotReadyError) return false;
    throw error;
  }
  return true;
}

/** Shows what `body` returns under a `Loading`, and counts how often the component's body runs. */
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
