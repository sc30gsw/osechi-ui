import type * as Core from "#/src/index.ts";
import type * as Dropzone from "../../dropzone/src/index.ts";

export type LibraryExports = typeof Core & typeof Dropzone;
