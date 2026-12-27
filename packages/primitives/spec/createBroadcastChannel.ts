import { createEffect } from "solid-js";
import { expect, onTestFinished, vi } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { BroadcastChannelReturn } from "#/src/index.ts";

type Peer = {
  readonly heard: MessageEvent[];
  readonly send: (message: unknown) => void;
};

function elsewhere(name: string): Peer {
  const heard: MessageEvent[] = [];
  const channel = new BroadcastChannel(name);
  channel.addEventListener("message", (event) => heard.push(event));
  onTestFinished(() => channel.close());
  return { heard, send: (message) => channel.postMessage(message) };
}

async function arrives<T>(
  env: PrimitiveBrowserEnv,
  { channel }: BroadcastChannelReturn<T>,
  send: () => void,
  type = "message",
): Promise<void> {
  const open = channel();
  if (open === null) throw new Error("no channel is open");
  const heard = env.record(open, type);
  send();
  await env.witnessed(heard, (seen) => seen.length > 0, `a ${type} event`);
  env.flush();
}

const names = { count: 0 };

function freshName(): string {
  names.count += 1;
  return `osechi-spec-${names.count}`;
}

export const createBroadcastChannelSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createBroadcastChannel.start.open",
      says: "opens a channel of the name, with no message and no error yet",
      status: "holds",
      env: "browser",
      check: (env) => {
        const name = freshName();
        const { supported, channel, data, error } = env.mount(() =>
          env.library.createBroadcastChannel(name),
        );
        expect([supported(), channel()?.name, data(), error()]).toEqual([
          true,
          name,
          undefined,
          null,
        ]);
      },
    },
    {
      id: "createBroadcastChannel.supported.missing",
      says: "is not supported where the browser has no BroadcastChannel, and post and close do nothing there",
      status: "holds",
      env: "browser",
      check: (env) => {
        onTestFinished(env.replaced(window, "BroadcastChannel", undefined));
        const { supported, channel, post, close } = env.mount(() =>
          env.library.createBroadcastChannel(freshName()),
        );
        post("lost");
        close();
        expect([supported(), channel()]).toEqual([false, null]);
      },
    },
    {
      id: "createBroadcastChannel.post.reaches-others",
      says: "post reaches the others on the channel, and not the one that posts",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const name = freshName();
        const peer = elsewhere(name);
        const [ours, other] = env.mount(() => [
          env.library.createBroadcastChannel(name),
          env.library.createBroadcastChannel(name),
        ]);
        await arrives(env, other, () => ours.post({ page: 2 }));
        await env.witnessed(peer.heard, (seen) => seen.length > 0, "the message in the peer");
        expect([ours.data(), other.data(), peer.heard[0]?.data]).toEqual([
          undefined,
          { page: 2 },
          { page: 2 },
        ]);
      },
    },
    {
      id: "createBroadcastChannel.post.first-effect",
      says: "post reaches the others from the first run of an effect created after the channel",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const name = freshName();
        const peer = elsewhere(name);
        env.mount(() => {
          const { post } = env.library.createBroadcastChannel(name);
          createEffect(
            () => undefined,
            () => post("here"),
          );
        });
        await env.witnessed(peer.heard, (seen) => seen.length > 0, "the first message");
        expect(peer.heard.map(({ data }) => data)).toEqual(["here"]);
      },
    },
    {
      id: "createBroadcastChannel.post.not-cloneable",
      says: "post throws the browser's error for a message it cannot copy",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { post } = env.mount(() => env.library.createBroadcastChannel(freshName()));
        expect(() => post(() => undefined)).toThrow(DOMException);
      },
    },
    {
      id: "createBroadcastChannel.data.each-message",
      says: "data is the last message, and an effect that reads it runs for each one, an equal one too",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const name = freshName();
        const { send } = elsewhere(name);
        const seen: unknown[] = [];
        const ours = env.mount(() => {
          const made = env.library.createBroadcastChannel(name);
          createEffect(made.data, (message) => {
            seen.push(message);
          });
          return made;
        });
        for (const message of ["signed out", "signed out", "signed in"]) {
          await arrives(env, ours, () => send(message));
        }
        expect(seen).toEqual([undefined, "signed out", "signed out", "signed in"]);
      },
    },
    {
      id: "createBroadcastChannel.error.messageerror",
      says: "error is the event of a message the browser could not read, and data stays",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const ours = env.mount(() => env.library.createBroadcastChannel(freshName()));
        const event = new MessageEvent("messageerror");
        await arrives(env, ours, () => ours.channel()?.dispatchEvent(event), "messageerror");
        expect([ours.error() === event, ours.data()]).toEqual([true, undefined]);
      },
    },
    {
      id: "createBroadcastChannel.close.stops",
      says: "close closes the channel, after which post sends nothing and data keeps the last message",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const name = freshName();
        const peer = elsewhere(name);
        const ours = env.mount(() => env.library.createBroadcastChannel(name));
        await arrives(env, ours, () => peer.send("last"));
        const witness = env.mount(() => env.library.createBroadcastChannel(name));
        ours.close();
        env.flush();
        ours.post("after close");
        await arrives(env, witness, () => peer.send("after"));
        expect([ours.channel(), ours.data(), peer.heard]).toEqual([null, "last", []]);
      },
    },
    {
      id: "createBroadcastChannel.name.moves",
      says: "a change of name leaves the old channel for the new one, after close too, and keeps the last message until another arrives",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [first, second, third] = [freshName(), freshName(), freshName()];
        const [name, setName] = env.createSignal(first);
        const peers = [elsewhere(first), elsewhere(second)];
        const ours = env.mount(() => env.library.createBroadcastChannel(name));
        await arrives(env, ours, () => peers[0].send("first"));
        const old = env.mount(() => env.library.createBroadcastChannel(first));
        setName(second);
        env.flush();
        await arrives(env, old, () => peers[0].send("late"));
        expect([ours.channel()?.name, ours.data()]).toEqual([second, "first"]);
        await arrives(env, ours, () => peers[1].send("second"));
        expect(ours.data()).toBe("second");
        ours.close();
        setName(third);
        env.flush();
        expect(ours.channel()?.name).toBe(third);
      },
    },
    {
      id: "createBroadcastChannel.close.beside-a-new-name",
      says: "close beside a change of name closes the old channel, and the new one opens, in either order",
      status: "holds",
      env: "browser",
      check: (env) => {
        const names = [freshName(), freshName(), freshName()] as const;
        const [name, setName] = env.createSignal<string>(names[0]);
        const { channel, close } = env.mount(() => env.library.createBroadcastChannel(name));
        const first = channel();
        setName(names[1]);
        close();
        env.flush();
        const second = channel();
        expect(second?.name).toBe(names[1]);
        close();
        setName(names[2]);
        env.flush();
        expect(channel()?.name).toBe(names[2]);
        for (const left of [first, second])
          expect(() => left?.postMessage("closed")).toThrow(DOMException);
      },
    },
    {
      id: "createBroadcastChannel.supported.refused",
      says: "has no channel where the browser refuses one with a SecurityError, at first or for a new name, and post does nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [name, setName] = env.createSignal(freshName());
        const moved = env.mount(() => env.library.createBroadcastChannel(name));
        const restore = env.replaced(
          window,
          "BroadcastChannel",
          vi.fn<(name: string) => BroadcastChannel>(function refuse() {
            throw new DOMException("blocked", "SecurityError");
          }) as unknown as typeof BroadcastChannel,
        );
        try {
          const { channel, post } = env.mount(() => env.library.createBroadcastChannel("refused"));
          post("lost");
          setName(freshName());
          env.flush();
          expect([channel(), moved.channel()]).toEqual([null, null]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createBroadcastChannel.lifecycle.dispose",
      says: "closes the channel when its owner is disposed, after which post sends nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { channel, post } = env.mount(() => env.library.createBroadcastChannel(freshName()));
        const open = channel();
        env.unmount();
        post("late");
        expect(() => open?.postMessage("closed")).toThrow(DOMException);
      },
    },
    {
      id: "createBroadcastChannel.server.nothing",
      says: "opens nothing on the server, and reads no browser resource there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { supported, channel, data, error, post, close } =
            env.library.createBroadcastChannel("server");
          post("lost");
          close();
          see(supported(), channel(), data(), error());
        });
        expect(read).toEqual({ touched: [], seen: [false, null, undefined, null] });
      },
    },
  ],
};
