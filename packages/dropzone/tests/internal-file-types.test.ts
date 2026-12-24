import { expect, test } from "vite-plus/test";
import { MIME_TYPES } from "#/src/constants.ts";
import { typeNamedBy } from "#/src/internal-file-types.ts";

test.each([
  ["notes.md", "text/markdown"],
  ["PHOTO.JPG", "image/jpeg"],
  ["backup.tar.gz", "application/gzip"],
  ["data.unknown", undefined],
  ["png", undefined],
  ["constructor.constructor", undefined],
])("%s names the type %s", (name, type) => {
  expect(typeNamedBy(name)).toBe(type);
});

test.each(Object.entries(MIME_TYPES))("a file named a.%s has the type %s", (extension, type) => {
  expect(typeNamedBy(`a.${extension}`)).toBe(type);
});
