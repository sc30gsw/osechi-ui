import { lookUp } from "#/src/internal-browser-api.ts";
import {
  type BrowserCallback,
  createBrowserValue,
  mapBrowserValue,
} from "#/src/internal-browser-value.ts";
import { watchEvents } from "#/src/internal-listener.ts";
import type { BrowserValue } from "#/src/types.ts";

type ConnectionReading = {
  downlink?: number;
  downlinkMax?: number;
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  rtt?: number;
  saveData?: boolean;
  type?: "bluetooth" | "cellular" | "ethernet" | "wifi" | "wimax" | "none" | "other" | "unknown";
};

type NetworkReading = ConnectionReading & { online: boolean };

type Connection = EventTarget & Readonly<ConnectionReading>;

type ConnectedNavigator = Navigator & {
  readonly connection?: Connection;
  readonly mozConnection?: Connection;
  readonly webkitConnection?: Connection;
};

/** Each value of the connection is `undefined` where the browser does not tell it. */
export type NetworkReturn = {
  /** Whether the browser has a network, `navigator.onLine`. */
  online: BrowserValue<boolean>;
  /** The estimated bandwidth, in megabits per second. */
  downlink: BrowserValue<number | undefined>;
  /** The highest bandwidth of the connection's technology, in megabits per second. */
  downlinkMax: BrowserValue<number | undefined>;
  /** The speed class that the measured round trips and bandwidth fit. */
  effectiveType: BrowserValue<ConnectionReading["effectiveType"]>;
  /** The estimated round-trip time, in milliseconds. */
  rtt: BrowserValue<number | undefined>;
  /** Whether the user asked the browser to use less data. */
  saveData: BrowserValue<boolean | undefined>;
  /** The kind of connection, such as `wifi`. */
  type: BrowserValue<ConnectionReading["type"]>;
};

const connectionOf: BrowserCallback<[], Connection | undefined> = () => {
  const from: ConnectedNavigator = navigator;
  return from.connection ?? from.mozConnection ?? from.webkitConnection;
};

const readNetwork: BrowserCallback<[connection: Connection | undefined], NetworkReading> = (
  connection,
) => ({
  online: lookUp(navigator, "onLine") ?? true,
  downlink: connection?.downlink,
  downlinkMax: connection?.downlinkMax,
  effectiveType: connection?.effectiveType,
  rtt: connection?.rtt,
  saveData: connection?.saveData,
  type: connection?.type,
});

/**
 * Whether the browser is online, and what it tells of the connection, `navigator.connection`, read
 * again on every `online` and `offline` of the window and every `change` of the connection. Only
 * some browsers have `navigator.connection`; elsewhere every value but `online` is `undefined`. The
 * loading value of `online` is `true`, and of the others `undefined`.
 *
 * `online()` says that there is a network, not that a request will succeed.
 *
 * ```tsx
 * const network = createNetwork();
 * return <Show when={!network.online()}>You are offline. Changes are kept on this device.</Show>;
 * ```
 */
export function createNetwork(): NetworkReturn {
  const network = createBrowserValue<NetworkReading>(
    (deliver, keep) => {
      const connection = connectionOf();
      const deliverRead = () => deliver(readNetwork(connection));
      deliverRead();
      keep(watchEvents(window, ["online", "offline"], deliverRead));
      if (connection) keep(watchEvents(connection, ["change"], deliverRead));
    },
    { loadingValue: { online: true } },
  );
  return {
    online: mapBrowserValue(network, ({ online }) => online),
    downlink: mapBrowserValue(network, ({ downlink }) => downlink),
    downlinkMax: mapBrowserValue(network, ({ downlinkMax }) => downlinkMax),
    effectiveType: mapBrowserValue(network, ({ effectiveType }) => effectiveType),
    rtt: mapBrowserValue(network, ({ rtt }) => rtt),
    saveData: mapBrowserValue(network, ({ saveData }) => saveData),
    type: mapBrowserValue(network, ({ type }) => type),
  };
}
