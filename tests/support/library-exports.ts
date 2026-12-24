import type * as Core from "#/packages/core/src/index.ts";
import type * as Dates from "#/packages/dates/src/index.ts";

export type LibraryExports = typeof Core & typeof Dates;
