import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { onTestFinished } from "vite-plus/test";

export function drawn(draw: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const unmount = render(draw, host);
  flush();
  const dispose = () => {
    unmount();
    host.remove();
  };
  onTestFinished(dispose);
  const the = (selector: string) => {
    const found = host.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`It has no ${selector}.`);
    return found;
  };
  return { host, the, dispose };
}
