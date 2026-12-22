import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

function recordingIn(calls: string[]) {
  return { onOpen: () => calls.push("onOpen"), onClose: () => calls.push("onClose") };
}

export const createDisclosureSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDisclosure.initial.state",
      says: "starts at initialState, closed by default",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [byDefault] = mount(() => library.createDisclosure());
        const [closed] = mount(() => library.createDisclosure(false));
        const [opened] = mount(() => library.createDisclosure(true));
        expect([byDefault(), closed(), opened()]).toEqual([false, false, true]);
      },
    },
    {
      id: "createDisclosure.open.once",
      says: "open opens and runs onOpen once, and does nothing while it is open",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { open }] = mount(() => library.createDisclosure(false, recordingIn(calls)));
        open();
        flush();
        expect([opened(), ...calls]).toEqual([true, "onOpen"]);
        open();
        flush();
        expect([opened(), ...calls]).toEqual([true, "onOpen"]);
      },
    },
    {
      id: "createDisclosure.close.once",
      says: "close closes and runs onClose once, and does nothing while it is closed",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { close }] = mount(() => library.createDisclosure(true, recordingIn(calls)));
        close();
        flush();
        expect([opened(), ...calls]).toEqual([false, "onClose"]);
        close();
        flush();
        expect([opened(), ...calls]).toEqual([false, "onClose"]);
      },
    },
    {
      id: "createDisclosure.toggle.flips",
      says: "toggle opens what is closed and closes what is open, and runs the callback of the side it takes",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { toggle }] = mount(() =>
          library.createDisclosure(false, recordingIn(calls)),
        );
        const seen: boolean[] = [];
        for (let step = 0; step < 3; step += 1) {
          toggle();
          flush();
          seen.push(opened());
        }
        expect(seen).toEqual([true, false, true]);
        expect(calls).toEqual(["onOpen", "onClose", "onOpen"]);
      },
    },
    {
      id: "createDisclosure.set.runs-no-callback",
      says: "set writes the state and runs neither callback, and the next request starts from it",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { set, open, toggle }] = mount(() =>
          library.createDisclosure(false, recordingIn(calls)),
        );
        set(true);
        flush();
        expect([opened(), ...calls]).toEqual([true]);
        open();
        flush();
        expect([opened(), ...calls]).toEqual([true]);
        toggle();
        flush();
        expect([opened(), ...calls]).toEqual([false, "onClose"]);
      },
    },
    {
      id: "createDisclosure.callbacks.optional",
      says: "every request works with neither callback given",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [opened, { open, close, toggle }] = mount(() => library.createDisclosure());
        const seen: boolean[] = [];
        for (const request of [open, close, toggle, toggle]) {
          request();
          flush();
          seen.push(opened());
        }
        expect(seen).toEqual([true, false, true, false]);
      },
    },
    {
      id: "createDisclosure.callbacks.latest",
      says: "a request runs the callback the options hold when it is made",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const calls: string[] = [];
        const options = { onOpen: () => calls.push("first"), onClose: () => calls.push("first") };
        const [, { open, close }] = mount(() => library.createDisclosure(false, options));
        options.onOpen = () => calls.push("latest onOpen");
        options.onClose = () => calls.push("latest onClose");
        open();
        close();
        expect(calls).toEqual(["latest onOpen", "latest onClose"]);
      },
    },
    {
      id: "createDisclosure.callbacks.run-before-the-write",
      says: "a callback runs before the state is written, so a request inside it is overwritten",
      status: {
        until: "createDisclosure 1",
        fails: "expected 'false onOpen onClose' to be 'true onOpen'",
      },
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { open }] = mount(() => {
          const disclosure = library.createDisclosure(false, {
            onOpen: () => {
              calls.push("onOpen");
              disclosure[1].close();
            },
            onClose: () => calls.push("onClose"),
          });
          return disclosure;
        });
        open();
        flush();
        expect([opened(), ...calls].join(" ")).toBe("true onOpen");
      },
    },
    {
      id: "createDisclosure.requests.same-tick",
      says: "requests of one tick each start from the one before, so open twice runs onOpen once and toggle twice changes nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [opened, { open, toggle }] = mount(() =>
          library.createDisclosure(false, recordingIn(calls)),
        );
        open();
        open();
        toggle();
        toggle();
        flush();
        expect(opened()).toBe(true);
        expect(calls).toEqual(["onOpen", "onClose", "onOpen"]);
      },
    },
    {
      id: "createDisclosure.server.initial-value",
      says: "gives its first value on the server without reading a browser global",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const seen: boolean[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [opened] = library.createDisclosure(true);
            seen.push(opened());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([true]);
      },
    },
  ],
};
