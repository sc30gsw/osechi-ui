import { createRoot, flush } from "solid-js";
import { afterEach, beforeEach, expect } from "vite-plus/test";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
  solidDevelopmentBuildLoaded,
} from "../../../../tests/support/solid-diagnostics.ts";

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

export async function settleTasks(): Promise<void> {
  await new Promise((settled) => setTimeout(settled));
}

export async function focusSettled(): Promise<void> {
  await settleTasks();
  flush();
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
    expect(gate?.finishDescribed() ?? [], "the grid raised a Solid development diagnostic").toEqual(
      [],
    );
  }
});
