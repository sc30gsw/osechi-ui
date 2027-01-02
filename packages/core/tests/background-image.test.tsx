import { renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { BackgroundImage } from "#/dist/index.js";

const src = "photo.png";

test.each([
  ["no bg", undefined, true],
  ["a base bg of undefined", { base: undefined }, true],
  ["a base bg", { base: "red" }, false],
  ["a bg", "red", false],
] as const)("with %s: src is drawn unless bg gives a value of its own", (_given, bg, isDrawn) => {
  const html = renderToString(() => <BackgroundImage src={src} bg={bg} />);
  expect(html.includes(src)).toBe(isDrawn);
});
