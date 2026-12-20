import { createComponent, render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = (await import("#/dist/index.js")) as typeof Library;
const created = createComponent as (component: unknown, props: object) => never;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const shown = (value: unknown) => (value instanceof Event ? "event" : String(value));

test.each([undefined, "data"])(
  "a bound pair [handler, %s] is called the same way on a part with a behaviour and on one without",
  async (data) => {
    const seen: Record<string, string[]> = { Box: [], "Tabs.Tab": [] };
    const pair = (name: string) => [
      (first: unknown, second: unknown) => seen[name].push(`${shown(first)}, ${shown(second)}`),
      data,
    ];
    const given = (name: string) => ({ onClick: pair(name), onFocus: pair(name) });
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => [
        created(library.Box, { ...given("Box"), tabIndex: 0, "data-probe": "", children: "box" }),
        created(library.Tabs, {
          defaultValue: "a",
          get children() {
            return created(library.Tabs.List, {
              get children() {
                return created(library.Tabs.Tab, {
                  ...given("Tabs.Tab"),
                  value: "b",
                  children: "tab",
                });
              },
            });
          },
        }),
      ],
      host,
    );
    try {
      await userEvent.click(host.querySelector("[data-probe]") as HTMLElement);
      await userEvent.click(host.querySelector('[role="tab"]') as HTMLElement);
      expect(seen.Box).toHaveLength(2);
      expect(seen["Tabs.Tab"]).toEqual(seen.Box);
    } finally {
      dispose();
      host.remove();
    }
  },
);
