export type Held<T> = { readonly value: T | undefined; readonly owes: boolean };

export type StorageSignal<T> =
  | { readonly kind: "start" | "hear" | "set"; readonly value: T | undefined }
  | { readonly kind: "remove" }
  | { readonly kind: "settle"; readonly held: Held<T>; readonly read: () => T | undefined };

type StorageStep<T> = {
  readonly held: Held<T>;
  readonly stores: "value" | "removal" | "nothing";
};

export function storageStep<T>(
  signal: StorageSignal<T>,
  fallback: () => T | undefined,
): StorageStep<T> {
  const orDefault = (value: T | undefined) => (value === undefined ? fallback() : value);
  switch (signal.kind) {
    case "settle": {
      if (!signal.held.owes) return { held: signal.held, stores: "nothing" };
      const value = orDefault(signal.read());
      return { held: { value, owes: false }, stores: value === undefined ? "nothing" : "value" };
    }
    case "remove":
      return { held: { value: fallback(), owes: false }, stores: "removal" };
    case "start":
      return { held: { value: signal.value, owes: true }, stores: "nothing" };
    case "hear":
      return { held: { value: orDefault(signal.value), owes: false }, stores: "nothing" };
    case "set": {
      const value = orDefault(signal.value);
      return { held: { value, owes: false }, stores: value === undefined ? "removal" : "value" };
    }
  }
}
