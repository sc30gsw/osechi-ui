import type { JSX } from "@solidjs/web";
import type { LibraryExports } from "../../../scripts/library-exports.ts";

export interface FieldsInTheirOwnFiles {}

export type TakesAnError = {
  [Name in keyof LibraryExports]: LibraryExports[Name] extends (props: infer Props) => JSX.Element
    ? "error" extends keyof Props
      ? Name
      : never
    : never;
}[keyof LibraryExports];

export const named = { "aria-label": "Field" } as const;
