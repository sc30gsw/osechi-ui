import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach } from "vite-plus/test";

const leaving: (() => void)[] = [];

afterEach(() => {
  for (const leave of leaving.splice(0)) leave();
});

export function drawn(draw: () => JSX.Element, width = 600) {
  const host = document.createElement("div");
  host.style.width = `${width}px`;
  document.body.append(host);
  const dispose = render(draw, host);
  flush();
  leaving.push(() => {
    dispose();
    host.remove();
  });
  const all = <Of extends Element = HTMLElement>(selector: string) => [
    ...host.querySelectorAll<Of>(selector),
  ];
  const the = (selector: string) => {
    const [found] = all(selector);
    if (found === undefined) throw new Error(`It has no ${selector}.`);
    return found;
  };
  return { all, host, the };
}
