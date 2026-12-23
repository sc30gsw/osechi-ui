import { expect, test } from "vite-plus/test";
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
