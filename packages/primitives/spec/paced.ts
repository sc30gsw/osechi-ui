import { render } from "@solidjs/web";
import {
  type Accessor,
  createComponent,
  createMemo,
  type Element,
  Errored,
  Loading,
  onCleanup,
} from "solid-js";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Clock = { readonly pass: (ms: number) => void; readonly running: () => number };

export function onAClock(
  { flush, replaced, unmount }: PrimitiveBrowserEnv,
  run: (clock: Clock) => void,
): void {
  const timers = new Map<number, { at: number; run: () => void }>();
  const time = { now: 0, last: 0 };
  const schedule = (callback: () => void, wait = 0) => {
    time.last += 1;
    timers.set(time.last, { at: time.now + wait, run: callback });
    return time.last;
  };
  const restores = [
    replaced(window, "setTimeout", schedule as unknown as typeof setTimeout),
    replaced(window, "clearTimeout", ((id: number) => {
      timers.delete(id);
    }) as typeof clearTimeout),
  ];
  const pass = (ms: number) => {
    flush();
    const until = time.now + ms;
    for (;;) {
      const [due] = [...timers].toSorted(([, left], [, right]) => left.at - right.at);
      if (due === undefined || due[1].at > until) break;
      time.now = due[1].at;
      timers.delete(due[0]);
      due[1].run();
    }
    time.now = until;
    flush();
  };
  try {
    run({ pass, running: () => timers.size });
    unmount();
  } finally {
    for (const restore of restores) restore();
  }
}

export function onAPage(
  { mount }: Pick<PrimitiveBrowserEnv, "mount">,
  body: () => () => string,
): { readonly text: () => string | null; readonly bodies: () => number } {
  const host = document.createElement("div");
  const page = { bodies: 0 };
  const Body = () => {
    page.bodies += 1;
    return createMemo(body()) as unknown as Element;
  };
  const Page = () =>
    createComponent(Errored, {
      fallback: "failed",
      get children() {
        return createComponent(Loading, {
          fallback: "loading",
          get children() {
            return createComponent(Body, {});
          },
        });
      },
    });
  mount(() => onCleanup(render(Page, host)));
  return { text: () => host.textContent, bodies: () => page.bodies };
}

export function loadingOption<T>(): {
  readonly option: () => Accessor<T>;
  readonly loads: (value: T) => Promise<void>;
} {
  const answer = Promise.withResolvers<T>();
  return {
    option: () => createMemo(() => answer.promise),
    loads: async (value) => {
      answer.resolve(value);
      await answer.promise;
    },
  };
}
