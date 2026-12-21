import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createReducedMotion } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";
import { replaced } from "#/tests/support/replace.ts";

const query = "(prefers-reduced-motion: reduce)";

function fakeMatchMedia(initial: boolean) {
  const queries: string[] = [];
  const state = { matches: initial };
  const target = new EventTarget();
  const list = Object.assign(target, {
    media: query,
    get matches() {
      return state.matches;
    },
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
  }) as unknown as MediaQueryList;
  const restore = replaced(window, "matchMedia", (text: string) => {
    queries.push(text);
    return list;
  });
  return {
    queries,
    restore,
    emit(next: boolean) {
      state.matches = next;
      target.dispatchEvent(new Event("change"));
    },
  };
}

test("reads (prefers-reduced-motion: reduce) immediately regardless of initialValue", () => {
  const on = fakeMatchMedia(true);
  try {
    const reduced = mount(() => createReducedMotion(false));
    expect(reduced()).toBe(true);
    expect(on.queries).toEqual([query]);
  } finally {
    on.restore();
  }
  unmount();
  const off = fakeMatchMedia(false);
  try {
    const reduced = mount(() => createReducedMotion(true));
    expect(reduced()).toBe(false);
    expect(off.queries).toEqual([query]);
  } finally {
    off.restore();
  }
});

test("follows change events and stops after the owner is disposed", async () => {
  const media = fakeMatchMedia(false);
  try {
    const reduced = mount(() => createReducedMotion());
    expect(reduced()).toBe(false);
    media.emit(true);
    await expect.poll(reduced, engineWait).toBe(true);
    unmount();
    media.emit(false);
    await Promise.resolve();
    await Promise.resolve();
    flush();
    expect(reduced()).toBe(true);
  } finally {
    media.restore();
  }
});

test("falls back to initialValue read once when matchMedia is missing or throws SecurityError", () => {
  const [initial, setInitial] = createSignal(true);
  const restoreMissing = replaced(window, "matchMedia", undefined);
  try {
    const reduced = mount(() => createReducedMotion(initial));
    setInitial(false);
    flush();
    expect(reduced()).toBe(true);
  } finally {
    restoreMissing();
  }
  unmount();
  const restoreBlocked = replaced(window, "matchMedia", () => {
    throw new DOMException("blocked", "SecurityError");
  });
  try {
    const withDefault = mount(() => createReducedMotion());
    const withTrue = mount(() => createReducedMotion(true));
    expect([withDefault(), withTrue()]).toEqual([false, true]);
  } finally {
    restoreBlocked();
  }
});
