import { createRoot, flush } from "solid-js";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
  solidDevelopmentBuildLoaded,
} from "../../../../tests/support/solid-diagnostics.ts";
import { createForm } from "#/src/index.ts";

const disposers: (() => void)[] = [];
const diagnostics: { gate?: SolidDiagnosticsGate } = {};

export function mount<T>(create: () => T): T {
  const created = createRoot((dispose) => {
    disposers.push(dispose);
    return create();
  });
  flush();
  return created;
}

export function disposeOnUnmount(dispose: () => void): void {
  disposers.push(dispose);
}

export const mountForm = ((options?: Parameters<typeof createForm>[0]) =>
  mount(() => createForm(options))) as typeof createForm;

export async function settleMicrotasks(): Promise<void> {
  for (const _round of Array.from({ length: 12 })) await Promise.resolve();
}

export function unmount(): void {
  for (const dispose of disposers.splice(0).reverse()) dispose();
  flush();
}

beforeEach(() => {
  diagnostics.gate = openSolidDiagnosticsGate({ exclusive: true });
  expect(solidDevelopmentBuildLoaded(), "the browser project runs Solid's development build").toBe(
    true,
  );
});

afterEach(() => {
  const { gate } = diagnostics;
  diagnostics.gate = undefined;
  try {
    unmount();
  } finally {
    expect(gate?.finishDescribed() ?? [], "the form raised a Solid development diagnostic").toEqual(
      [],
    );
  }
});
