import { expect } from "vite-plus/test";
import { fakeMatchMedia } from "#/spec/fake-match-media.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createPreferredColorSchemeSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createPreferredColorScheme.read.at-once",
      says: "reads (prefers-color-scheme: dark) at once, whatever the initial value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, replaced }) => {
        const seen: unknown[] = [];
        for (const matches of [true, false]) {
          const media = fakeMatchMedia(replaced, matches);
          try {
            const preferred = mount(() =>
              library.createPreferredColorScheme(matches ? "light" : "dark"),
            );
            seen.push([preferred(), media.queries]);
          } finally {
            unmount();
            media.restore();
          }
        }
        expect(seen).toEqual([
          ["dark", ["(prefers-color-scheme: dark)"]],
          ["light", ["(prefers-color-scheme: dark)"]],
        ]);
      },
    },
    {
      id: "createPreferredColorScheme.change.until-disposed",
      says: "follows each change of the system's scheme until its owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount, replaced }) => {
        const media = fakeMatchMedia(replaced, false);
        try {
          const preferred = mount(() => library.createPreferredColorScheme());
          const seen = [preferred()];
          const turns = async (dark: boolean) => {
            media.emit(dark);
            await nextTask();
            seen.push(preferred());
          };
          await turns(true);
          await turns(false);
          unmount();
          await turns(true);
          expect(seen).toEqual(["light", "dark", "light", "light"]);
          expect(media.listenerCount()).toBe(0);
        } finally {
          media.restore();
        }
      },
    },
    {
      id: "createPreferredColorScheme.missing-api.initial-value",
      says: "gives the initial value, read once, or light, where the browser has no matchMedia or blocks it",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, flush, replaced, createSignal }) => {
        const blocked = () => {
          throw new DOMException("blocked", "SecurityError");
        };
        for (const matchMedia of [undefined, blocked]) {
          const [initial, setInitial] = createSignal<"light" | "dark">("dark");
          const restore = replaced(window, "matchMedia", matchMedia);
          try {
            const plain = mount(() => library.createPreferredColorScheme());
            const given = mount(() => library.createPreferredColorScheme(initial));
            setInitial("light");
            flush();
            expect([plain(), given()]).toEqual(["light", "dark"]);
          } finally {
            unmount();
            restore();
          }
        }
      },
    },
    {
      id: "createPreferredColorScheme.error.other-error-propagates",
      says: "hands an error of matchMedia other than a SecurityError to the caller",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", () => {
          throw new TypeError("unexpected failure");
        });
        try {
          const preferred = mount(() => library.createPreferredColorScheme("dark"));
          expect(() => preferred()).toThrow("unexpected failure");
        } finally {
          restore();
        }
      },
    },
    {
      id: "createPreferredColorScheme.server.initial-value",
      says: "gives the initial value, or light, on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        const { createPreferredColorScheme } = env.library;
        const read = readOnTheServer(env, (see) =>
          see(
            createPreferredColorScheme()(),
            createPreferredColorScheme("light")(),
            createPreferredColorScheme("dark")(),
          ),
        );
        expect(read).toEqual({ touched: [], seen: ["light", "light", "dark"] });
      },
    },
  ],
};
