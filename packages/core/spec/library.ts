import type * as Dates from "../../dates/src/index.ts";
import type * as Core from "#/src/index.ts";

export type LibraryExports = typeof Core & typeof Dates;
