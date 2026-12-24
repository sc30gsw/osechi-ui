import type { PrimitiveBrowserEnv } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";

type ConnectionValues = {
  downlink?: number;
  downlinkMax?: number;
  effectiveType?: string;
  rtt?: number;
  saveData?: boolean;
  type?: string;
};

type ConnectionMember = "connection" | "mozConnection" | "webkitConnection";

type FakeNetwork = {
  readonly connectionChanges: (values: ConnectionValues) => Promise<void>;
  readonly goes: (state: "online" | "offline") => Promise<void>;
  readonly restore: () => void;
};

export function fakeNetwork(
  { replaced }: Pick<PrimitiveBrowserEnv, "replaced">,
  initial: { online: boolean | undefined; on?: ConnectionMember; values?: ConnectionValues },
): FakeNetwork {
  const connection = Object.assign(new EventTarget(), initial.values);
  const withConnection = navigator as Navigator & Record<ConnectionMember, unknown>;
  const online = replaced(navigator, "onLine", initial.online);
  const members = (["connection", "mozConnection", "webkitConnection"] as const).map((member) =>
    replaced(withConnection, member, member === initial.on ? connection : undefined),
  );
  const restores = [online, ...members];
  return {
    connectionChanges: async (values) => {
      Object.assign(connection, values);
      connection.dispatchEvent(new Event("change"));
      await nextTask();
    },
    goes: async (state) => {
      restores.push(replaced(navigator, "onLine", state === "online"));
      window.dispatchEvent(new Event(state));
      await nextTask();
    },
    restore: () => {
      for (const restore of restores.splice(0).reverse()) restore();
    },
  };
}
