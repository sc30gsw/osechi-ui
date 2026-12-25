import { MIME_TYPES } from "#/src/constants.ts";

const typesByExtension = {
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
} as const;

export function typeNamedBy(name: string): string | undefined {
  const extension = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
  return Object.entries(typesByExtension).find(
    ([known]) => name.includes(".") && known === extension,
  )?.[1];
}
