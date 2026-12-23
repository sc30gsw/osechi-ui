import type { PrimitiveSpec } from "#/spec/format.ts";
import { storageEntries } from "#/spec/storage-checks.ts";

export const createLocalStorageSpec: PrimitiveSpec = {
  entries: storageEntries({
    unit: "createLocalStorage",
    area: "localStorage",
    create: (library, options) => library.createLocalStorage(options),
    read: (library, options) => library.readLocalStorageValue(options),
  }),
};
