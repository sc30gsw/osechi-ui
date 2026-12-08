import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("a Tabs mounted in the browser names each panel by aria-controls and raises no Solid diagnostic", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Tabs, {
        defaultValue: "one",
        get children() {
          return [
            createComponent(library.Tabs.List, {
              "aria-label": "owned",
              get children() {
                return [
                  createComponent(library.Tabs.Tab, { value: "one", children: "One" }),
                  createComponent(library.Tabs.Tab, { value: "two", children: "Two" }),
                ];
              },
            }),
            createComponent(library.Tabs.Panel, { value: "one", children: "One panel" }),
            createComponent(library.Tabs.Panel, { value: "two", children: "Two panel" }),
          ];
        },
      }),
    host,
  );
  flush();
  try {
    const controls = [...host.querySelectorAll('[role="tab"]')].map((tab) =>
      tab.getAttribute("aria-controls"),
    );
    expect(controls).toEqual([...host.querySelectorAll('[role="tabpanel"]')].map(({ id }) => id));
  } finally {
    dispose();
    host.remove();
  }
});
