import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

export function scroller(): { root: HTMLElement; near: HTMLElement; below: HTMLElement } {
  const root = document.createElement("div");
  root.style.cssText = "position: relative; height: 100px; width: 100px; overflow: auto";
  const at = (top: number) => {
    const element = document.createElement("div");
    element.style.cssText = `position: absolute; top: ${top}px; height: 20px; width: 20px`;
    root.append(element);
    return element;
  };
  document.body.append(root);
  return { root, near: at(0), below: at(150) };
}

export function disconnectsOnDispose(
  { mount, flush, unmount, replaced }: PrimitiveBrowserEnv,
  create: () => { ref: (element: Element) => void },
): void {
  let disconnected = 0;
  class Counting extends IntersectionObserver {
    override disconnect(): void {
      disconnected += 1;
      super.disconnect();
    }
  }
  const restore = replaced(window, "IntersectionObserver", Counting);
  try {
    const { ref } = mount(create);
    ref(scroller().near);
    flush();
    expect(disconnected).toBe(0);
    unmount();
    expect(disconnected).toBe(1);
  } finally {
    restore();
  }
}
