import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Dropzone } from "#/dist/index.js";
import { createDropzone } from "#/src/internal-dropzone.ts";

test("a dropzone renders on the server idle, with the accept of its input, and reads no browser resource", () => {
  const html = renderToString(() =>
    createComponent(() => {
      const { shown, accept, open } = createDropzone({
        takesFiles: true,
        accept: { "image/*": [".png"] },
        maxSize: Number.POSITIVE_INFINITY,
        multiple: true,
        maxFiles: undefined,
        validator: undefined,
        activateOnClick: true,
        activateOnDrag: true,
        activateOnKeyboard: true,
        dragEventsBubbling: true,
        preventDropOnDocument: true,
        useFsAccessApi: true,
      });
      return `${shown()} ${accept()} ${typeof open}`;
    }, {}),
  );
  expect(html).toBe("idle .png function");
});

test("the server gives openRef no function, since no file dialog can open there", () => {
  const given: unknown[] = [];
  const html = renderToString(() =>
    createComponent(Dropzone, { onDrop: () => {}, openRef: (open) => given.push(open) }),
  );
  expect(html).toContain("osechi-Dropzone-root");
  expect(given).toEqual([]);
});
