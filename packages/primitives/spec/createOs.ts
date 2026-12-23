import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { readOnTheServer } from "#/spec/server.ts";

const agents = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
  android: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36",
  chromebook: "Mozilla/5.0 (X11; CrOS x86_64 16000.0.0) AppleWebKit/537.36",
  linux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36",
  other: "Mozilla/5.0 (PlayStation 5 4.03) AppleWebKit/605.1.15",
} as const;

function osWith(
  { library, mount, replaced, unmount }: PrimitiveBrowserEnv,
  userAgent: string,
  touch = false,
): string {
  const restores = [replaced(navigator, "userAgent", userAgent)];
  if (touch) restores.push(replaced(document, "ontouchend", null));
  try {
    return mount(() => library.createOs())();
  } finally {
    unmount();
    for (const restore of restores.reverse()) restore();
  }
}

export const createOsSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createOs.read.user-agent",
      says: "names the system of the user agent at once, Android and ChromeOS before Linux",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { iphone, mac, windows, android, chromebook, linux } = agents;
        expect(
          [iphone, mac, windows, android, chromebook, linux].map((agent) => osWith(env, agent)),
        ).toEqual(["ios", "macos", "windows", "android", "chromeos", "linux"]);
      },
    },
    {
      id: "createOs.read.ipad-as-a-mac",
      says: "gives ios for a Mac's user agent on a device that takes touch, as an iPad sends it",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect([osWith(env, agents.mac, true), osWith(env, agents.windows, true)]).toEqual([
          "ios",
          "windows",
        ]);
      },
    },
    {
      id: "createOs.read.unknown",
      says: "gives undetermined for a user agent that names no known system",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect(osWith(env, agents.other)).toBe("undetermined");
      },
    },
    {
      id: "createOs.server.undetermined",
      says: "gives undetermined on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: (env) => {
        expect(readOnTheServer(env, (see) => see(env.library.createOs()()))).toEqual({
          touched: [],
          seen: ["undetermined"],
        });
      },
    },
  ],
};
