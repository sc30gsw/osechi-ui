import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

function leave(target: Element, init?: MouseEventInit): void {
  target.dispatchEvent(new MouseEvent("mouseleave", init));
}

export const createPageLeaveSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createPageLeave.leave.document-element",
      says: "calls the callback each time the pointer leaves the document element, and not when it leaves an element inside",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const calls: string[] = [];
        mount(() => library.createPageLeave(() => calls.push("left")));
        leave(document.body);
        expect(calls).toEqual([]);
        leave(document.documentElement);
        leave(document.documentElement);
        expect(calls).toEqual(["left", "left"]);
      },
    },
    {
      id: "createPageLeave.leave.prevented-event",
      says: "calls the callback when another listener has prevented the default of the leave",
      status: {
        until: "createPageLeave 2",
        fails: "expected [] to deeply equal [ 'left' ]",
      },
      env: "browser",
      check: ({ library, mount }) => {
        const calls: string[] = [];
        const prevent = (event: Event) => event.preventDefault();
        mount(() => library.createPageLeave(() => calls.push("left")));
        window.addEventListener("mouseleave", prevent, { capture: true, once: true });
        leave(document.documentElement, { cancelable: true });
        expect(calls).toEqual(["left"]);
      },
    },
    {
      id: "createPageLeave.callback.latest-value",
      says: "runs a callback that reads a signal with the signal's current value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const calls: string[] = [];
        const [name, setName] = createSignal("first");
        mount(() => library.createPageLeave(() => calls.push(name())));
        setName("second");
        flush();
        leave(document.documentElement);
        expect(calls).toEqual(["second"]);
      },
    },
    {
      id: "createPageLeave.callback.receives-event",
      says: "hands the callback the mouseleave event",
      status: {
        until: "createPageLeave 1",
        fails: "expected [] to deeply equal [ 'mouseleave' ]",
      },
      env: "browser",
      check: ({ library, mount }) => {
        const given: unknown[] = [];
        mount(() => library.createPageLeave((...values: unknown[]) => given.push(...values)));
        leave(document.documentElement);
        expect(given.map((value) => (value instanceof MouseEvent ? value.type : value))).toEqual([
          "mouseleave",
        ]);
      },
    },
    {
      id: "createPageLeave.lifecycle.dispose-removes-listener",
      says: "calls nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount }) => {
        const calls: string[] = [];
        mount(() => library.createPageLeave(() => calls.push("left")));
        leave(document.documentElement);
        unmount();
        leave(document.documentElement);
        expect(calls).toEqual(["left"]);
      },
    },
    {
      id: "createPageLeave.server.no-browser-read",
      says: "reads no browser global and calls nothing during server rendering",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const calls: string[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            library.createPageLeave(() => calls.push("left"));
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(calls).toEqual([]);
      },
    },
  ],
};
