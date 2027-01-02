import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

export const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

export const settled = () => new Promise((resolve) => setTimeout(resolve));

const heldDown = />\}$/;

async function untilHeard(type: "click" | "keyup", times: number, send: () => Promise<void>) {
  let left = times;
  let done = () => {};
  const all = new Promise<void>((resolve) => {
    done = resolve;
  });
  const hear = () => {
    left -= 1;
    if (left === 0) done();
  };
  window.addEventListener(type, hear, true);
  await send();
  await all;
  window.removeEventListener(type, hear, true);
}

export const click = (element: Element, options?: Parameters<typeof userEvent.click>[1]) =>
  untilHeard("click", 1, () => userEvent.click(element, options));

export const keyboard = (keys: string) =>
  untilHeard(
    "keyup",
    (keys.match(/\{[^}]+\}|./g) ?? []).filter((key) => !heldDown.test(key)).length,
    () => userEvent.keyboard(keys),
  );

export function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const cells = () => [...host.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')];
  return {
    host,
    cells,
    shown: () =>
      cells()
        .map(({ value }) => value || "_")
        .join(""),
    focused: () => cells().findIndex((cell) => cell === document.activeElement),
  };
}

type Composing = { readonly texts: readonly string[]; readonly end: string };

export function composeIn(cell: HTMLInputElement, { texts, end }: Composing) {
  for (const text of texts) {
    cell.value = text;
    cell.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  }
  cell.value = end;
  cell.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
}
