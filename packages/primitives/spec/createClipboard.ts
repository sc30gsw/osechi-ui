import { createMemo } from "solid-js";
import { expect, onTestFinished } from "vite-plus/test";
import { fakeTimers } from "#/spec/fake-timers.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { ClipboardOptions } from "#/src/index.ts";

type Write = { text: string; land: () => Promise<void>; refuse: (error: Error) => Promise<void> };

function fakeClipboard({ replaced }: Pick<PrimitiveBrowserEnv, "replaced">): Write[] {
  const writes: Write[] = [];
  const writeText = (text: string) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const settled = async (settle: () => void) => {
      settle();
      await Promise.resolve();
    };
    writes.push({
      text,
      land: () => settled(resolve),
      refuse: (error) => settled(() => reject(error)),
    });
    return promise;
  };
  onTestFinished(replaced(navigator, "clipboard", { writeText } as unknown as Clipboard));
  return writes;
}

function clipboard(env: PrimitiveBrowserEnv, options?: () => ClipboardOptions) {
  const writes = fakeClipboard(env);
  const timers = fakeTimers(env);
  const { copy, reset, copied, error } = env.mount(() => env.library.createClipboard(options?.()));
  const shown = () => {
    env.flush();
    return { copied: copied(), error: error() };
  };
  return { writes, timers, copy, reset, shown };
}

const nothing = { copied: false, error: null };
const success = { copied: true, error: null };

export const createClipboardSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createClipboard.copy.lands",
      says: "writes the text, and turns copied true once the browser has written it, not before",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, copy, shown } = clipboard(env);
        expect(shown()).toEqual(nothing);
        copy("a link");
        expect(writes.map(({ text }) => text)).toEqual(["a link"]);
        expect(shown()).toEqual(nothing);
        await writes[0].land();
        expect(shown()).toEqual(success);
      },
    },
    {
      id: "createClipboard.copy.any-value",
      says: "writes a value that is no text as String gives it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { writes, copy } = clipboard(env);
        for (const value of [7, null, undefined, true, ["a", "b"], ""]) copy(value);
        expect(writes.map(({ text }) => text)).toEqual([
          "7",
          "null",
          "undefined",
          "true",
          "a,b",
          "",
        ]);
      },
    },
    {
      id: "createClipboard.copy.refused",
      says: "gives the browser's error and turns copied false when a copy fails after one that landed, and drops the error once a copy lands",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, copy, shown } = clipboard(env);
        const denied = new DOMException("denied", "NotAllowedError");
        copy("first");
        await writes[0].land();
        copy("second");
        expect(shown()).toEqual(success);
        await writes[1].refuse(denied);
        expect(shown().copied).toBe(false);
        expect(shown().error).toBe(denied);
        copy("third");
        await writes[2].land();
        expect(shown()).toEqual(success);
      },
    },
    {
      id: "createClipboard.copy.latest-counts",
      says: "shows the result of the latest copy, whatever an older one does later",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, copy, shown } = clipboard(env);
        copy("first");
        copy("second");
        await writes[1].land();
        await writes[0].refuse(new Error("too late"));
        expect(shown()).toEqual(success);
        const denied = new Error("denied");
        copy("third");
        copy("fourth");
        await writes[3].refuse(denied);
        await writes[2].land();
        expect(shown()).toEqual({ copied: false, error: denied });
      },
    },
    {
      id: "createClipboard.copy.unsupported",
      says: "gives an error that names the missing navigator.clipboard, and throws nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced }) => {
        onTestFinished(replaced(navigator, "clipboard", undefined));
        const { copy, copied, error } = mount(() => library.createClipboard());
        copy("a link");
        flush();
        expect([copied(), error()?.message]).toEqual([
          false,
          "createClipboard: navigator.clipboard is not supported",
        ]);
      },
    },
    {
      id: "createClipboard.timeout.default",
      says: "turns copied false 2000 milliseconds after the copy landed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, timers, copy, shown } = clipboard(env);
        copy("a link");
        expect(timers.delays()).toEqual([]);
        await writes[0].land();
        expect(timers.delays()).toEqual([2000]);
        timers.end();
        expect(shown()).toEqual(nothing);
      },
    },
    {
      id: "createClipboard.timeout.live",
      says: "waits as long as timeout says when the copy lands, 0 among them, and the default where it is undefined",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [timeout, setTimeoutOption] = env.createSignal<number | undefined>(500);
        const { writes, timers, copy } = clipboard(env, () => ({ timeout }));
        for (const [index, [next, delay]] of [
          [500, 500],
          [0, 0],
          [undefined, 2000],
        ].entries()) {
          copy("a link");
          setTimeoutOption(next);
          env.flush();
          await writes[index].land();
          expect(timers.delays()).toEqual([delay]);
        }
      },
    },
    {
      id: "createClipboard.timeout.loading",
      says: "shows a copy that lands while timeout is still loading, and ends it by the default",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const answer = Promise.withResolvers<number>();
        const { writes, timers, copy, shown } = clipboard(env, () => ({
          timeout: createMemo(() => answer.promise),
        }));
        copy("a link");
        await writes[0].land();
        expect(shown()).toEqual(success);
        expect(timers.delays()).toEqual([2000]);
        timers.end();
        expect(shown()).toEqual(nothing);
        answer.resolve(500);
        await answer.promise;
        env.flush();
        copy("a link");
        await writes[1].land();
        expect(timers.delays()).toEqual([500]);
      },
    },
    {
      id: "createClipboard.timeout.restarts",
      says: "starts the timeout again when another copy lands, and keeps it running while that copy is on its way",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, timers, copy, shown } = clipboard(env);
        copy("first");
        await writes[0].land();
        copy("second");
        expect(timers.delays()).toHaveLength(1);
        timers.end();
        expect(shown()).toEqual(nothing);
        await writes[1].land();
        copy("third");
        await writes[2].land();
        expect(timers.delays()).toHaveLength(1);
        expect(shown()).toEqual(success);
      },
    },
    {
      id: "createClipboard.timeout.keeps-an-error",
      says: "keeps an error that came while the timeout of an earlier copy ran",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, timers, copy, shown } = clipboard(env);
        const denied = new Error("denied");
        copy("first");
        await writes[0].land();
        copy("second");
        await writes[1].refuse(denied);
        timers.end();
        expect(shown()).toEqual({ copied: false, error: denied });
      },
    },
    {
      id: "createClipboard.reset.clears",
      says: "turns copied false and error null, and ends the timeout",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, timers, copy, reset, shown } = clipboard(env);
        copy("first");
        await writes[0].land();
        reset();
        expect(shown()).toEqual(nothing);
        expect(timers.delays()).toEqual([]);
        copy("second");
        await writes[1].refuse(new Error("denied"));
        reset();
        expect(shown()).toEqual(nothing);
      },
    },
    {
      id: "createClipboard.reset.pending-copy",
      says: "ignores the result of a copy that was on its way",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, copy, reset, shown } = clipboard(env);
        copy("first");
        reset();
        await writes[0].land();
        expect(shown()).toEqual(nothing);
        copy("second");
        reset();
        await writes[1].refuse(new Error("denied"));
        expect(shown()).toEqual(nothing);
      },
    },
    {
      id: "createClipboard.lifecycle.dispose",
      says: "ends the timeout once its owner is disposed, starts none for a copy that lands later, and copies nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { writes, timers, copy } = clipboard(env);
        copy("first");
        await writes[0].land();
        copy("second");
        env.unmount();
        expect(timers.delays()).toEqual([]);
        await writes[1].land();
        copy("third");
        expect([timers.delays(), writes.length]).toEqual([[], 2]);
      },
    },
    {
      id: "createClipboard.server.nothing-copied",
      says: "shows nothing on the server, where copy and reset do nothing, and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { copy, reset, copied, error } = env.library.createClipboard();
          copy("a link");
          reset();
          see(copied(), error());
        });
        expect([touched, seen]).toEqual([[], [false, null]]);
      },
    },
  ],
};
