import type * as Carousel from "#/packages/carousel/src/index.ts";
import type * as Core from "#/packages/core/src/index.ts";
import type * as Dates from "#/packages/dates/src/index.ts";
import type * as Dropzone from "#/packages/dropzone/src/index.ts";

export type LibraryExports = typeof Core & typeof Carousel & typeof Dates & typeof Dropzone;
