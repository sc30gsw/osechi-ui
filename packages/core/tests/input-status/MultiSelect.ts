import { createComponent, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import { library } from "#/tests/font-family.ts";
import { named } from "#/tests/input-status.ts";

declare module "#/tests/input-status.ts" {
  interface FieldsInTheirOwnFiles {
    readonly MultiSelect: (typeof multiSelectInputStatus)["MultiSelect"];
  }
}

export const multiSelectInputStatus = {
  MultiSelect: () =>
    createComponent(library.MultiSelect, { ...named, data: ["a"], error: "Wrong" }),
} satisfies { readonly [Name in keyof typeof Library]?: () => JSX.Element };
