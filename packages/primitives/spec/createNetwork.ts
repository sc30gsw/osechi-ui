import { expect } from "vite-plus/test";
import { fakeNetwork } from "#/spec/fake-connection.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { NetworkReturn } from "#/src/index.ts";

const names = [
  "online",
  "downlink",
  "downlinkMax",
  "effectiveType",
  "rtt",
  "saveData",
  "type",
] as const;

const wifi = {
  downlink: 10,
  downlinkMax: 100,
  effectiveType: "4g",
  rtt: 50,
  saveData: false,
  type: "wifi",
};

const untold = [undefined, undefined, undefined, undefined, undefined, undefined];

function readAll(network: NetworkReturn): unknown[] {
  return names.map((name) => network[name]());
}

export const createNetworkSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createNetwork.read.at-once",
      says: "gives navigator.onLine and every value of navigator.connection at once",
      status: "holds",
      env: "browser",
      check: (env) => {
        const fake = fakeNetwork(env, { online: false, on: "connection", values: wifi });
        try {
          const network = env.mount(() => env.library.createNetwork());
          expect(readAll(network)).toEqual([false, 10, 100, "4g", 50, false, "wifi"]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.missing-api.no-connection",
      says: "still gives online, and undefined for the rest, where the browser has no navigator.connection",
      status: "holds",
      env: "browser",
      check: (env) => {
        const fake = fakeNetwork(env, { online: false });
        try {
          const network = env.mount(() => env.library.createNetwork());
          expect(readAll(network)).toEqual([false, ...untold]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.missing-api.no-online",
      says: "gives online as true where the browser has no navigator.onLine",
      status: "holds",
      env: "browser",
      check: (env) => {
        const fake = fakeNetwork(env, { online: undefined, on: "connection", values: wifi });
        try {
          expect(env.mount(() => env.library.createNetwork()).online()).toBe(true);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.read.prefixed-connection",
      says: "reads and follows a connection under its mozConnection or webkitConnection name",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const on of ["mozConnection", "webkitConnection"] as const) {
          const fake = fakeNetwork(env, { online: true, on, values: wifi });
          try {
            const network = env.mount(() => env.library.createNetwork());
            const before = network.rtt();
            await fake.connectionChanges({ rtt: 300 });
            expect([before, network.rtt()]).toEqual([50, 300]);
          } finally {
            env.unmount();
            fake.restore();
          }
        }
      },
    },
    {
      id: "createNetwork.change.online-offline",
      says: "follows offline and online of the window, and reads the connection again with them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const fake = fakeNetwork(env, { online: true, on: "connection", values: wifi });
        try {
          const network = env.mount(() => env.library.createNetwork());
          const seen = [network.online()];
          await fake.goes("offline");
          seen.push(network.online());
          await fake.goes("online");
          seen.push(network.online());
          expect(seen).toEqual([true, false, true]);
          expect(network.effectiveType()).toBe("4g");
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.change.connection",
      says: "follows a change of the connection and keeps online",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const fake = fakeNetwork(env, { online: false, on: "connection", values: wifi });
        try {
          const network = env.mount(() => env.library.createNetwork());
          await fake.connectionChanges({ effectiveType: "3g", rtt: 400, saveData: true });
          expect(readAll(network)).toEqual([false, 10, 100, "3g", 400, true, "wifi"]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.lifecycle.dispose",
      says: "follows neither the window nor the connection once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const fake = fakeNetwork(env, { online: true, on: "connection", values: wifi });
        try {
          const network = env.mount(() => env.library.createNetwork());
          expect(network.online()).toBe(true);
          env.unmount();
          await fake.connectionChanges({ rtt: 900 });
          await fake.goes("offline");
          expect([network.online(), network.rtt()]).toEqual([true, 50]);
        } finally {
          fake.restore();
        }
      },
    },
    {
      id: "createNetwork.server.online",
      says: "gives online as true and the rest as undefined on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        expect(readOnTheServer(env, (see) => see(...readAll(env.library.createNetwork())))).toEqual(
          { touched: [], seen: [true, ...untold] },
        );
      },
    },
  ],
};
