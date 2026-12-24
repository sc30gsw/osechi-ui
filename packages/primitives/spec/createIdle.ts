import { expect } from "vite-plus/test";
import { fakeClock, onAFakeClock } from "#/spec/fake-clock.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";

const byDefault = ["keydown", "mousemove", "touchmove", "click", "scroll", "wheel"] as const;

function happens({ flush }: PrimitiveBrowserEnv, type: string, target: EventTarget = document) {
  target.dispatchEvent(new Event(type, { bubbles: true }));
  flush();
}

export const createIdleSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createIdle.initialState.first-value",
      says: "starts at initialState, idle by default",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, () => {
          const { library, mount } = env;
          const seen = [undefined, {}, { initialState: true }, { initialState: false }].map(
            (options) => mount(() => library.createIdle(1000, options))(),
          );
          expect(seen).toEqual([true, true, true, false]);
        }),
    },
    {
      id: "createIdle.timeout.without-an-event",
      says: "turns idle when the timeout passes from the start, without waiting for a first event",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const idle = env.mount(() => env.library.createIdle(1000, { initialState: false }));
          passes(999);
          expect(idle()).toBe(false);
          passes(1);
          expect(idle()).toBe(true);
        }),
    },
    {
      id: "createIdle.activity.default-events",
      says: "takes each of keydown, mousemove, touchmove, click, scroll and wheel for activity by default, and no other event",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const idle = env.mount(() => env.library.createIdle(1000));
          const seen = [...byDefault, "keyup", "focusin"].map((type) => {
            happens(env, type);
            const after = idle();
            passes(1000);
            return [type, after, idle()];
          });
          expect(seen).toEqual([
            ...byDefault.map((type) => [type, false, true]),
            ["keyup", true, true],
            ["focusin", true, true],
          ]);
        }),
    },
    {
      id: "createIdle.activity.waits-again",
      says: "waits the whole timeout again from each activity",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const idle = env.mount(() => env.library.createIdle(1000));
          happens(env, "touchmove");
          passes(700);
          happens(env, "mousemove");
          passes(999);
          expect(idle()).toBe(false);
          passes(1);
          expect(idle()).toBe(true);
        }),
    },
    {
      id: "createIdle.activity.page-scroll",
      says: "takes a scroll of the page for activity, and not one of an element inside it",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, () => {
          const idle = env.mount(() => env.library.createIdle(1000));
          document.body.dispatchEvent(new Event("scroll"));
          env.flush();
          expect(idle()).toBe(true);
          document.dispatchEvent(new Event("scroll", { bubbles: true }));
          env.flush();
          expect(idle()).toBe(false);
        }),
    },
    {
      id: "createIdle.activity.stopped-event",
      says: "sees activity in a widget that stops its events",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, () => {
          const widget = document.createElement("div");
          widget.addEventListener("keydown", (event) => event.stopPropagation());
          document.body.append(widget);
          const idle = env.mount(() => env.library.createIdle(1000));
          happens(env, "keydown", widget);
          expect(idle()).toBe(false);
        }),
    },
    {
      id: "createIdle.events.live",
      says: "follows only the events it is given, and the new ones when the list changes, down to none",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (_clock, passes) => {
          const [events, setEvents] = env.createSignal<(keyof DocumentEventMap)[]>(["click"]);
          const idle = env.mount(() => env.library.createIdle(1000, { events }));
          const activeAfter = (type: string) => {
            happens(env, type);
            const active = !idle();
            passes(1000);
            return active;
          };
          const seen = [activeAfter("click"), activeAfter("keydown")];
          setEvents(["keydown"]);
          env.flush();
          seen.push(activeAfter("click"), activeAfter("keydown"));
          setEvents([]);
          env.flush();
          seen.push(activeAfter("click"), activeAfter("keydown"));
          expect(seen).toEqual([true, false, false, true, false, false]);
        }),
    },
    {
      id: "createIdle.events.compared-by-value",
      says: "keeps its wait when the list is read again with the same events",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [tick, setTick] = env.createSignal(0);
          env.mount(() =>
            env.library.createIdle(1000, { events: () => (tick() < 0 ? [] : ["click"]) }),
          );
          passes(750);
          setTick(1);
          env.flush();
          expect(clock.waits()).toEqual([250]);
        }),
    },
    {
      id: "createIdle.timeout.live",
      says: "keeps its value and waits the whole new timeout when the timeout changes",
      status: "holds",
      env: "browser",
      check: (env) =>
        onAFakeClock(env, (clock, passes) => {
          const [timeout, setTimeout] = env.createSignal(1000);
          const idle = env.mount(() => env.library.createIdle(timeout));
          happens(env, "click");
          passes(600);
          setTimeout(300);
          env.flush();
          expect([clock.waits(), idle()]).toEqual([[300], false]);
          passes(300);
          setTimeout(500);
          env.flush();
          expect([clock.waits(), idle()]).toEqual([[500], true]);
        }),
    },
    {
      id: "createIdle.lifecycle.dispose",
      says: "waits for nothing and follows nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const clock = fakeClock(env.replaced);
        try {
          const idle = env.mount(() => env.library.createIdle(1000));
          env.unmount();
          happens(env, "click");
          expect([clock.waits(), idle()]).toEqual([[], true]);
        } finally {
          clock.restore();
        }
      },
    },
    {
      id: "createIdle.server.initial-state",
      says: "gives initialState on the server, idle by default, and reads no browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          see(
            env.library.createIdle(1000)(),
            env.library.createIdle(1000, { initialState: false })(),
          );
        });
        expect([touched, seen]).toEqual([[], [true, false]]);
      },
    },
  ],
};
