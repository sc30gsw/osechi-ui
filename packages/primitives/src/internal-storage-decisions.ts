export type Held<T> = { readonly value: T | undefined; readonly owes: boolean };

export type StorageSignal<T> =
  | { readonly kind: "start" | "hear" | "set"; readonly value: T | undefined }
  | { readonly kind: "remove" }
  | { readonly kind: "settle"; readonly held: Held<T> };

export type StorageStep<T> = {
  readonly held: Held<T>;
  readonly stores: "value" | "removal" | "nothing";
};

function shown<T>(value: T | undefined, fallback: T | undefined, owes: boolean): Held<T> {
  return { value: value === undefined ? fallback : value, owes };
}

export function storageStep<T>(signal: StorageSignal<T>, fallback: T | undefined): StorageStep<T> {
  switch (signal.kind) {
    case "settle":
      return {
        held: { value: signal.held.value, owes: false },
        stores: signal.held.owes && signal.held.value !== undefined ? "value" : "nothing",
      };
    case "remove":
      return { held: { value: fallback, owes: false }, stores: "removal" };
    case "start":
    case "hear":
      return { held: shown(signal.value, fallback, signal.kind === "start"), stores: "nothing" };
    case "set":
      return {
        held: shown(signal.value, fallback, false),
        stores: signal.value === undefined && fallback === undefined ? "removal" : "value",
      };
  }
}
