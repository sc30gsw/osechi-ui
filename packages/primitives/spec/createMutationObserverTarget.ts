import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function recorder() {
  const targets: Node[] = [];
  const callback: MutationCallback = (records) => {
    for (const entry of records) targets.push(entry.target);
  };
  return { targets, callback };
}

function detachedBox(): HTMLDivElement {
  return document.createElement("div");
}

export const createMutationObserverTargetSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMutationObserverTarget.observer.reports-mutations",
      says: "createMutationObserver reports mutations on the element its ref is attached to",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const { targets, callback } = recorder();
        const element = detachedBox();
        const ref = mount(() => library.createMutationObserver(callback, { childList: true }));
        ref(element);
        flush();
        element.append(document.createElement("span"));
        await nextTask();
        expect(targets).toEqual([element]);
      },
    },
    {
      id: "createMutationObserverTarget.observer.reconnects-on-options-change",
      says: "createMutationObserver reconnects when reactive options change and ignores unrequested mutations",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const attributes: (string | null)[] = [];
        const element = detachedBox();
        const [options, setOptions] = createSignal<MutationObserverInit>({
          attributeFilter: ["data-first"],
        });
        const ref = mount(() =>
          library.createMutationObserver((records) => {
            for (const entry of records) attributes.push(entry.attributeName);
          }, options),
        );
        ref(element);
        flush();
        element.setAttribute("data-second", "a");
        await nextTask();
        expect(attributes).toEqual([]);
        setOptions({ attributeFilter: ["data-second"] });
        flush();
        element.setAttribute("data-first", "ignored");
        element.setAttribute("data-second", "b");
        await nextTask();
        expect(attributes).toEqual(["data-second"]);
      },
    },
    {
      id: "createMutationObserverTarget.observer.disconnects-on-dispose",
      says: "createMutationObserver stops observing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const { targets, callback } = recorder();
        const element = detachedBox();
        const ref = mount(() => library.createMutationObserver(callback, { childList: true }));
        ref(element);
        flush();
        unmount();
        element.append(document.createElement("span"));
        await nextTask();
        expect(targets).toEqual([]);
      },
    },
    {
      id: "createMutationObserverTarget.target.observes-direct-node",
      says: "observes a node passed directly and forwards its mutations",
      status: "holds",
      env: "browser",
      check: async ({ library, mount }) => {
        const { targets, callback } = recorder();
        const element = detachedBox();
        mount(() => library.createMutationObserverTarget(callback, { attributes: true }, element));
        element.setAttribute("data-state", "on");
        await nextTask();
        expect(targets).toEqual([element]);
      },
    },
    {
      id: "createMutationObserverTarget.target.accessor-and-switch",
      says: "follows a reactive target accessor, switches to the new node, and ignores null or undefined targets",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const { targets, callback } = recorder();
        const first = detachedBox();
        const second = detachedBox();
        const [target, setTarget] = createSignal<Node | null | undefined>(first);
        mount(() => library.createMutationObserverTarget(callback, { childList: true }, target));
        setTarget(second);
        flush();
        first.append("ignored");
        second.append("observed");
        await nextTask();
        setTarget(undefined);
        flush();
        second.append("ignored");
        await nextTask();
        setTarget(first);
        flush();
        setTarget(null);
        flush();
        first.append("ignored");
        await nextTask();
        expect(targets).toEqual([second]);
      },
    },
    {
      id: "createMutationObserverTarget.target.preserves-pending-on-equal-options",
      says: "does not drop pending mutations when reactive options or target accessor re-run with equal values",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const { targets, callback } = recorder();
        const element = detachedBox();
        const [tick, setTick] = createSignal(0);
        mount(() =>
          library.createMutationObserverTarget(
            callback,
            () => {
              tick();
              return { childList: true };
            },
            () => {
              tick();
              return element;
            },
          ),
        );
        element.append(document.createElement("span"));
        setTick(1);
        flush();
        await nextTask();
        expect(targets).toEqual([element]);
      },
    },
    {
      id: "createMutationObserverTarget.target.disconnects-on-dispose",
      says: "stops observing target mutations once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount }) => {
        const { targets, callback } = recorder();
        const element = detachedBox();
        mount(() => library.createMutationObserverTarget(callback, { childList: true }, element));
        unmount();
        element.append(document.createElement("span"));
        await nextTask();
        expect(targets).toEqual([]);
      },
    },
    {
      id: "createMutationObserverTarget.options.full-init-fields",
      says: "forwards MutationObserverInit options including subtree, characterData, and old-value flags",
      status: "holds",
      env: "browser",
      check: async ({ library, mount }) => {
        const seen: {
          type: MutationRecordType;
          oldValue: string | null;
        }[] = [];
        const element = detachedBox();
        const child = detachedBox();
        child.setAttribute("data-v", "1");
        const text = document.createTextNode("a");
        child.append(text);
        element.append(child);
        mount(() =>
          library.createMutationObserverTarget(
            (records) => {
              for (const record of records) {
                seen.push({ type: record.type, oldValue: record.oldValue });
              }
            },
            {
              attributes: true,
              attributeOldValue: true,
              characterData: true,
              characterDataOldValue: true,
              childList: true,
              subtree: true,
            },
            element,
          ),
        );
        child.setAttribute("data-v", "2");
        text.data = "b";
        child.append(document.createElement("span"));
        await nextTask();
        expect(seen).toEqual([
          { type: "attributes", oldValue: "1" },
          { type: "characterData", oldValue: "a" },
          { type: "childList", oldValue: null },
        ]);
      },
    },
    {
      id: "createMutationObserverTarget.server.no-browser-read",
      says: "does not read browser globals or call target accessor during server rendering",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const state = { targetCalled: false };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            library.createMutationObserverTarget(
              () => {},
              { attributes: true },
              () => {
                state.targetCalled = true;
                return undefined;
              },
            );
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(state.targetCalled).toBe(false);
      },
    },
  ],
};
