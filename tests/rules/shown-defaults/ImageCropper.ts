import type * as Library from "#/packages/core/src/index.ts";

export const imageCropperDefaults = {
  ImageCropper: { cropShape: '"rectangle"', maxZoom: "5", minZoom: "1", zoomStep: "0.1" },
  ImageCropperImage: { alt: '""' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
