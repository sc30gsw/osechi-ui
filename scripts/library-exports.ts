import type * as Animated from "#/packages/animated/src/index.ts";
import type * as Carousel from "#/packages/carousel/src/index.ts";
import type * as Core from "#/packages/core/src/index.ts";
import type * as DataGrid from "#/packages/data-grid/src/index.ts";
import type * as Dates from "#/packages/dates/src/index.ts";
import type * as Dropzone from "#/packages/dropzone/src/index.ts";

export type LibraryExports = typeof Core &
  typeof Animated &
  typeof Carousel &
  typeof DataGrid &
  typeof Dates &
  typeof Dropzone;
