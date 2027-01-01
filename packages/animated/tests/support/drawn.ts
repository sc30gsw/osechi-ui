import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach } from "vite-plus/test";

export function mountedOnPage(content: () => JSX.Element) {
  const host = document.createElement("div");
  host.style.width = "400px";
  document.body.append(host);
  const dispose = render(content, host);
  flush();
  return {
    host,
    leave: () => {
      dispose();
      host.remove();
    },
  };
}

const leaving: (() => void)[] = [];
afterEach(() => {
  for (const leave of leaving.splice(0)) leave();
});

export function drawn(content: () => JSX.Element): HTMLElement {
  const { host, leave } = mountedOnPage(content);
  leaving.push(leave);
  return host;
}
