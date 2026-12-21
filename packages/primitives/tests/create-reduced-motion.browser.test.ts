import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { fakeMatchMedia } from "#/spec/fake-match-media.ts";
import { createReducedMotion } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";
import { replaced } from "#/tests/support/replace.ts";

const query = "(prefers-reduced-motion: reduce)";

test("reads (prefers-reduced-motion: reduce) immediately regardless of initialValue", () => {
  const on = fakeMatchMedia(replaced, true);
  try {
    const reduced = mount(() => createReducedMotion(false));
    expect(reduced()).toBe(true);
    expect(on.queries).toEqual([query]);
  } finally {
    on.restore();
  }
  unmount();
  const off = fakeMatchMedia(replaced, false);
  try {
    const reduced = mount(() => createReducedMotion(true));
    expect(reduced()).toBe(false);
    expect(off.queries).toEqual([query]);
  } finally {
    off.restore();
  }
});

test("follows change events and stops after the owner is disposed", async () => {
  const media = fakeMatchMedia(replaced, false);
  try {
    const reduced = mount(() => createReducedMotion());
    expect(reduced()).toBe(false);
    expect(media.listenerCount()).toBe(1);
    media.emit(true);
    await expect.poll(reduced, engineWait).toBe(true);
    unmount();
    expect(media.listenerCount()).toBe(0);
    media.emit(false);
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
