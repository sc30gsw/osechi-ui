import { MIME_TYPES } from "#/src/constants.ts";

const typesByExtension: ReadonlyMap<string, string> = new Map(
  Object.entries({
    ...MIME_TYPES,
    bmp: "image/bmp",
    css: "text/css",
    gz: "application/gzip",
    htm: "text/html",
    html: "text/html",
    ico: "image/x-icon",
    jpg: "image/jpeg",
    js: "application/javascript",
    json: "application/json",
    md: "text/markdown",
    mjs: "application/javascript",
    mp3: "audio/mpeg",
    ogg: "audio/ogg",
    tif: "image/tiff",
    tiff: "image/tiff",
    txt: "text/plain",
    wasm: "application/wasm",
    wav: "audio/x-wav",
    weba: "audio/webm",
    webm: "video/webm",
    xml: "application/xml",
  }),
);

export function typeNamedBy(name: string): string | undefined {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? undefined : typesByExtension.get(name.slice(dot + 1).toLowerCase());
}
