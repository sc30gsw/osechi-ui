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
      id: "createPageLeave.leave.prevented-not-called",
      says: "calls nothing for a leave whose default another listener has prevented, and calls back for the next one",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const calls: string[] = [];
        const prevent = (event: Event) => event.preventDefault();
        mount(() => library.createPageLeave(() => calls.push("left")));
        window.addEventListener("mouseleave", prevent, { capture: true, once: true });
        leave(document.documentElement, { cancelable: true });
        expect(calls).toEqual([]);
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
      id: "createPageLeave.callback.no-argument",
      says: "calls the callback with no argument, as its type says",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const calls: unknown[][] = [];
        mount(() => library.createPageLeave((...values: unknown[]) => calls.push(values)));
        leave(document.documentElement);
        expect(calls).toEqual([[]]);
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
