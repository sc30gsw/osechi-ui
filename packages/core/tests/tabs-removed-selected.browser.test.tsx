import { createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("removing the selected tab leaves no tab selected and reports no change, as the reference keeps its value", async () => {
  const [hasSecond, setHasSecond] = createSignal(true);
  const changes: Array<string | null> = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Tabs, {
        defaultValue: "two",
        onChange: (value: string | null) => changes.push(value),
        get children() {
          return createComponent(library.Tabs.List, {
            "aria-label": "removed",
            get children() {
              return [
                createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
                () =>
                  hasSecond()
                    ? createComponent(library.Tabs.Tab, { value: "two", children: "Two" })
                    : null,
                createComponent(library.Tabs.Tab, { value: "three", children: "Three" }),
              ];
            },
          });
        },
      }),
    host,
  );
  flush();
  const selected = () =>
    [...host.querySelectorAll('[role="tab"][aria-selected="true"]')].map((tab) => tab.textContent);
  try {
    expect(selected()).toEqual(["Two"]);
    setHasSecond(false);
    flush();
    await nextFrame();
    expect(selected()).toEqual([]);
    expect(changes).toEqual([]);
  } finally {
    dispose();
    host.remove();
  }
});
