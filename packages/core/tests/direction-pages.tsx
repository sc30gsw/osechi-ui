import { render } from "@solidjs/web";
import { flush } from "solid-js";
import type * as Library from "#/src/index.ts";

type Controls = ReturnType<typeof Library.createDirection>;

const { createDirection } = (await import("#/dist/index.js")) as typeof Library;

export function mounted(view: () => unknown, dir?: Library.Direction) {
  const host = document.createElement("div");
  if (dir !== undefined) host.dir = dir;
  host.style.width = "40rem";
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

export function reader() {
  const read: { controls?: Controls } = {};
  const Reader = () => {
    read.controls = createDirection();
    return <output>{read.controls.dir()}</output>;
  };
  const controls = () => {
    if (read.controls === undefined) throw new Error("The reader has not rendered.");
    return read.controls;
  };
  return { Reader, controls };
}
