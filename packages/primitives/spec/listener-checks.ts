import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry } from "#/spec/format.ts";
import type { ListenerOptions, MaybeAccessor } from "#/src/index.ts";

type Library = PrimitiveBrowserEnv["library"];

type Listen = (
  library: Library,
  type: MaybeAccessor<string>,
  listener: (event: Event) => void,
  options?: MaybeAccessor<ListenerOptions | undefined>,
) => (target: HTMLElement) => void;

type ListenerUnit = {
  readonly unit: string;
  readonly listen: Listen;
  readonly targetOf: (element: HTMLElement) => EventTarget;
};

export const ping = "osechi-ping";
const pong = "osechi-pong";

export function fire(target: EventTarget, type: string = ping): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

function stage(): { element: HTMLElement; child: HTMLElement } {
  const element = document.createElement("div");
  const child = document.createElement("span");
  element.append(child);
  document.body.append(element);
  return { element, child };
}

function stopsPing(element: HTMLElement): void {
  element.addEventListener(ping, (event) => event.stopPropagation());
}

export function listenerEntries({ unit, listen, targetOf }: ListenerUnit): PrimitiveEntry[] {
  const listening = (
    { library, mount, flush }: PrimitiveBrowserEnv,
    ...asked: Parameters<Listen> extends [Library, ...infer Rest] ? Rest : never
  ) => {
    const { element, child } = stage();
    mount(() => listen(library, ...asked))(element);
    flush();
    return { target: targetOf(element), child };
  };
  return [
    {
      id: `${unit}.listen.each-event`,
      says: "calls the listener with each event of its type on its target, from the target or from inside it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: Event[] = [];
        const { target, child } = listening(env, ping, (event) => seen.push(event));
        const [own, inner] = [fire(target), fire(child)];
        fire(target, pong);
        expect(seen).toHaveLength(2);
        expect([seen[0] === own, seen[1] === inner]).toEqual([true, true]);
      },
    },
    {
      id: `${unit}.listener.latest-value`,
      says: "runs a listener that reads a signal with the signal's current value, without adding it again",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: string[] = [];
        const [name, setName] = env.createSignal("first");
        const { target } = listening(env, ping, () => seen.push(name()));
        const added: string[] = [];
        const restore = env.replaced(target, "addEventListener", (type: string) => {
          added.push(type);
        });
        try {
          setName("second");
          env.flush();
        } finally {
          restore();
        }
        fire(target);
        expect([seen, added]).toEqual([["second"], []]);
      },
    },
    {
      id: `${unit}.type.any-name`,
      says: "listens to a name of the platform's event map, a prefixed one and a name of the page's own",
      status: "holds",
      env: "browser",
      check: (env) => {
        const names = ["click", "scrollend", "webkittransitionend", ping];
        const seen: string[] = [];
        for (const name of names) {
          const { target } = listening(env, name, (event) => seen.push(event.type));
          fire(target, name);
          env.unmount();
        }
        expect(seen).toEqual(names);
      },
    },
    {
      id: `${unit}.type.live`,
      says: "moves the listener to the new type when the type changes",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: string[] = [];
        const [type, setType] = env.createSignal(ping);
        const { target } = listening(env, type, (event) => seen.push(event.type));
        fire(target);
        setType(pong);
        env.flush();
        fire(target);
        fire(target, pong);
        expect(seen).toEqual([ping, pong]);
      },
    },
    {
      id: `${unit}.options.capture`,
      says: "hears an event that stops inside its target with capture on, as a boolean or in an object, and does not with it off or left out",
      status: "holds",
      env: "browser",
      check: (env) => {
        const heard = [true, { capture: true }, false, { capture: false }, {}, undefined].map(
          (options) => {
            const seen: Event[] = [];
            const { child } = listening(env, ping, (event) => seen.push(event), options);
            stopsPing(child);
            fire(child);
            env.unmount();
            return seen.length;
          },
        );
        expect(heard).toEqual([1, 1, 0, 0, 0, 0]);
      },
    },
    {
      id: `${unit}.options.capture-live`,
      says: "removes the listener with the capture it was added with when capture changes, and adds it with the new one",
      status: "holds",
      env: "browser",
      check: (env) => {
        const phases: number[] = [];
        const [options, setOptions] = env.createSignal<ListenerOptions>(true);
        const { child } = listening(env, ping, (event) => phases.push(event.eventPhase), options);
        for (const next of [{ capture: false }, { capture: true }, false]) {
          fire(child);
          setOptions(next);
          env.flush();
        }
        fire(child);
        expect(phases).toEqual([
          Event.CAPTURING_PHASE,
          Event.BUBBLING_PHASE,
          Event.CAPTURING_PHASE,
          Event.BUBBLING_PHASE,
        ]);
      },
    },
    {
      id: `${unit}.options.passive`,
      says: "cannot prevent the default while passive is on, and can once it is off",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [options, setOptions] = env.createSignal<ListenerOptions>({ passive: true });
        const { target } = listening(env, ping, (event) => event.preventDefault(), options);
        const passive = fire(target).defaultPrevented;
        setOptions({ passive: false });
        env.flush();
        expect([passive, fire(target).defaultPrevented]).toEqual([false, true]);
      },
    },
    {
      id: `${unit}.options.once`,
      says: "runs once with once on, and on every event again once it is off",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: Event[] = [];
        const [options, setOptions] = env.createSignal<ListenerOptions>({ once: true });
        const { target } = listening(env, ping, (event) => seen.push(event), options);
        fire(target);
        fire(target);
        const once = seen.length;
        setOptions({ once: false });
        env.flush();
        fire(target);
        fire(target);
        expect([once, seen.length]).toEqual([1, 3]);
      },
    },
    {
      id: `${unit}.options.signal`,
      says: "stops when its signal aborts, and not when a signal it was given before does",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: Event[] = [];
        const [first, second] = [new AbortController(), new AbortController()];
        const [options, setOptions] = env.createSignal<ListenerOptions>({ signal: first.signal });
        const { target } = listening(env, ping, (event) => seen.push(event), options);
        setOptions({ signal: second.signal });
        env.flush();
        first.abort();
        fire(target);
        const afterTheFirst = seen.length;
        second.abort();
        fire(target);
        expect([afterTheFirst, seen.length]).toEqual([1, 1]);
      },
    },
    {
      id: `${unit}.options.compared-by-value`,
      says: "keeps the listener when its options are read again with equal values, so a spent once stays spent",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: Event[] = [];
        const [tick, setTick] = env.createSignal(0);
        const { target } = listening(
          env,
          ping,
          (event) => seen.push(event),
          () => ({ once: tick() >= 0 }),
        );
        fire(target);
        setTick(1);
        env.flush();
        fire(target);
        expect(seen).toHaveLength(1);
      },
    },
    {
      id: `${unit}.lifecycle.dispose`,
      says: "hears nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const seen: Event[] = [];
        const { target } = listening(env, ping, (event) => seen.push(event));
        fire(target);
        env.unmount();
        fire(target);
        expect(seen).toHaveLength(1);
      },
    },
    {
      id: `${unit}.server.no-browser-read`,
      says: "reads no browser global and adds no listener during server rendering",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            listen(library, ping, () => undefined);
            return "";
          });
        });
        expect(touched).toEqual([]);
      },
    },
  ];
}
