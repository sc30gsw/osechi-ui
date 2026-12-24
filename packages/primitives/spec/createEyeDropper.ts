import { expect, onTestFinished } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { EyeDropperColor, EyeDropperOpenOptions } from "#/src/index.ts";

type Picker = (options: EyeDropperOpenOptions) => Promise<EyeDropperColor>;

const red = { sRGBHex: "#ff0000" };

function browserWith({ replaced }: PrimitiveBrowserEnv, pick: Picker | undefined): void {
  const EyeDropper =
    pick &&
    class {
      open = pick;
    };
  onTestFinished(replaced(window as unknown as { EyeDropper: unknown }, "EyeDropper", EyeDropper));
}

export const createEyeDropperSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createEyeDropper.supported.available",
      says: "is supported where the browser has EyeDropper",
      status: "holds",
      env: "browser",
      check: (env) => {
        browserWith(env, () => Promise.resolve(red));
        expect(env.mount(() => env.library.createEyeDropper()).supported()).toBe(true);
      },
    },
    {
      id: "createEyeDropper.supported.missing",
      says: "is not supported where the browser has none, and open resolves with undefined",
      status: "holds",
      env: "browser",
      check: async (env) => {
        browserWith(env, undefined);
        const { supported, open } = env.mount(() => env.library.createEyeDropper());
        expect(supported()).toBe(false);
        expect(await open()).toBeUndefined();
      },
    },
    {
      id: "createEyeDropper.supported.opera",
      says: "is not supported in Opera, though it has the class, and opens nothing there",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const asked: EyeDropperOpenOptions[] = [];
        browserWith(env, (options) => {
          asked.push(options);
          return Promise.resolve(red);
        });
        onTestFinished(
          env.replaced(navigator, "userAgent", `${navigator.userAgent} OPR/120.0.0.0`),
        );
        const { supported, open } = env.mount(() => env.library.createEyeDropper());
        expect(supported()).toBe(false);
        expect(await open()).toBeUndefined();
        expect(asked).toEqual([]);
      },
    },
    {
      id: "createEyeDropper.open.color",
      says: "opens the browser's picker with the options it is given, and resolves with the colour",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const asked: EyeDropperOpenOptions[] = [];
        browserWith(env, (options) => {
          asked.push(options);
          return Promise.resolve(red);
        });
        const { open } = env.mount(() => env.library.createEyeDropper());
        const { signal } = new AbortController();
        expect([await open(), await open({ signal })]).toEqual([red, red]);
        expect(asked).toEqual([{}, { signal }]);
      },
    },
    {
      id: "createEyeDropper.open.rejects",
      says: "rejects with the browser's error when the user cancels",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const cancelled = new DOMException("The user canceled the selection.", "AbortError");
        browserWith(env, () => Promise.reject(cancelled));
        const { open } = env.mount(() => env.library.createEyeDropper());
        await expect(open()).rejects.toBe(cancelled);
      },
    },
    {
      id: "createEyeDropper.lifecycle.dispose",
      says: "opens nothing once its owner is disposed, and resolves with undefined",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const asked: EyeDropperOpenOptions[] = [];
        browserWith(env, (options) => {
          asked.push(options);
          return Promise.resolve(red);
        });
        const { open } = env.mount(() => env.library.createEyeDropper());
        env.unmount();
        expect(await open()).toBeUndefined();
        expect(asked).toEqual([]);
      },
    },
    {
      id: "createEyeDropper.server.unsupported",
      says: "is not supported on the server, where open does nothing, and reads no browser global there",
      status: "holds",
      env: "server",
      check: async (env) => {
        const opened: Promise<unknown>[] = [];
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { supported, open } = env.library.createEyeDropper();
          opened.push(open());
          see(supported());
        });
        expect([touched, seen, await Promise.all(opened)]).toEqual([[], [false], [undefined]]);
      },
    },
  ],
};
