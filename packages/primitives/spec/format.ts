import type { Accessor } from "solid-js";
import type * as Primitives from "#/src/index.ts";

export type PrimitiveStatus = "holds" | { readonly until: string; readonly fails: string };

export type PrimitiveBrowserEnv = {
  readonly library: typeof Primitives;
  readonly viewport: (width: number, height: number) => Promise<void>;
  readonly hover: (element: Element) => Promise<void>;
  readonly mount: <T>(setup: () => T) => T;
  readonly flush: () => void;
  readonly unmount: () => void;
  readonly record: (target: EventTarget, type: string) => Event[];
  readonly replaced: <T extends object, K extends keyof T>(
    target: T,
    key: K,
    value: T[K] | undefined,
  ) => () => void;
  readonly engineWait: { readonly timeout: number };
  readonly witnessed: <T>(
    seen: readonly T[],
    predicate: (seen: readonly T[]) => boolean,
    label: string,
  ) => Promise<void>;
  readonly createSignal: <T>(initial: T) => [Accessor<T>, (next: T) => void];
  readonly keyboard: (keys: string) => Promise<void>;
  readonly click: (element: Element) => Promise<void>;
};

export type PrimitiveServerEnv = {
  readonly library: typeof Primitives;
  readonly render: (setup: () => string) => string;
  readonly browserResourcesReadDuring: (run: () => void) => readonly string[];
};

export type PrimitiveEntry =
  | {
      readonly id: string;
      readonly says: string;
      readonly status: PrimitiveStatus;
      readonly env: "browser";
      readonly check: (env: PrimitiveBrowserEnv) => void | Promise<void>;
    }
  | {
      readonly id: string;
      readonly says: string;
      readonly status: PrimitiveStatus;
      readonly env: "server";
      readonly check: (env: PrimitiveServerEnv) => void | Promise<void>;
    };

export type PrimitiveSpec = {
  readonly entries: readonly PrimitiveEntry[];
};
