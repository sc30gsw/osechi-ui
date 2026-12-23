import type { PrimitiveSpec } from "#/spec/format.ts";
import { storageEntries } from "#/spec/storage-checks.ts";

export const createSessionStorageSpec: PrimitiveSpec = {
  entries: storageEntries({
    unit: "createSessionStorage",
    area: "sessionStorage",
    create: (library, options) => library.createSessionStorage(options),
    read: (library, options) => library.readSessionStorageValue(options),
  }),
};
