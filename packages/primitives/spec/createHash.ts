import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveEntry, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";

function atHash(hash: string): void {
  const address = new URL(window.location.href);
  address.hash = hash;
  window.history.replaceState(window.history.state, "", address);
}

function inTheBrowser(
  id: string,
  says: string,
  check: (env: PrimitiveBrowserEnv) => void | Promise<void>,
): PrimitiveEntry {
  return {
    id: `createHash.${id}`,
    says,
    status: "holds",
    env: "browser",
    check: async (env) => {
      const before = window.location.hash;
      atHash("");
      try {
        await check(env);
      } finally {
        env.unmount();
        atHash(before);
      }
    },
  };
}

const written = [
  ["world", "#world"],
  ["#section", "#section"],
  ["hello world", "#hello%20world"],
  ["café", "#caf%C3%A9"],
  ["#hello%20world", "#hello%20world"],
  ["##twice", "##twice"],
  ["", ""],
  ["#", ""],
] as const;

export const createHashSpec: PrimitiveSpec = {
  entries: [
    inTheBrowser(
      "value.reads-at-once",
      "gives the address's hash with its # at its first read in a client-rendered page, or an empty string",
      ({ library, mount, unmount }) => {
        expect(mount(() => library.createHash())[0]()).toBe("");
        unmount();
        atHash("#hello");
        expect(mount(() => library.createHash())[0]()).toBe("#hello");
      },
    ),
    inTheBrowser(
      "value.follows",
      "follows the hash as a link, a script or the history changes it",
      async ({ library, mount, engineWait }) => {
        const [hash] = mount(() => library.createHash());
        window.location.hash = "#external";
        await expect.poll(hash, engineWait).toBe("#external");
        window.location.hash = "#next";
        await expect.poll(hash, engineWait).toBe("#next");
        window.history.back();
        await expect.poll(hash, engineWait).toBe("#external");
      },
    ),
    inTheBrowser(
      "set.address",
      "writes the hash into the address, with a # where the text has none, and gives it as the browser writes it",
      ({ library, mount, flush }) => {
        const [hash, setHash] = mount(() => library.createHash());
        for (const [given, expected] of written) {
          setHash(given);
          flush();
          expect([given, hash(), window.location.hash]).toEqual([given, expected, expected]);
        }
      },
    ),
    inTheBrowser(
      "set.equivalent",
      "keeps the browser's writing when a hash equal to it is set",
      ({ library, mount, flush }) => {
        atHash("#hello%20world");
        const [hash, setHash] = mount(() => library.createHash());
        setHash("hello world");
        flush();
        expect([hash(), window.location.hash]).toEqual(["#hello%20world", "#hello%20world"]);
      },
    ),
    inTheBrowser(
      "set.peers",
      "a hash one hook sets reaches every other hook",
      async ({ library, mount, engineWait }) => {
        const [, setHash] = mount(() => library.createHash());
        const [other] = mount(() => library.createHash());
        setHash("shared");
        await expect.poll(other, engineWait).toBe("#shared");
      },
    ),
    inTheBrowser(
      "lifecycle.dispose",
      "stops following and writes nothing once its owner is disposed",
      async ({ library, mount, unmount, record, witnessed }) => {
        const [hash, setHash] = mount(() => library.createHash());
        unmount();
        setHash("late");
        expect(window.location.hash).toBe("");
        const changes = record(window, "hashchange");
        window.location.hash = "#after";
        await witnessed(changes, (seen) => seen.length > 0, "the hashchange event");
        expect(hash()).toBe("");
      },
    ),
    {
      id: "createHash.server.loading-value",
      says: "is an empty string on the server, where setHash does nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const [hash, setHash] = env.library.createHash();
          setHash("section");
          see(hash());
        });
        expect(read).toEqual({ touched: [], seen: [""] });
      },
    },
  ],
};
