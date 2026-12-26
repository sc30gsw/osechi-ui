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

test.each([undefined, "data"])(
  "a bound pair [handler, %s] is called the same way on Button, CloseButton, Toggle and InputLabel as on Box",
  async (data) => {
    const box: string[] = [];
    const button: string[] = [];
    const close: string[] = [];
    const toggle: string[] = [];
    const label: string[] = [];
    const pair = (calls: string[]) => [
      (first: unknown, second: unknown) => calls.push(`${shown(first)}, ${shown(second)}`),
      data,
    ];
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => [
        created(library.Box, {
          onClick: pair(box),
          tabIndex: 0,
          "data-probe": "box",
          children: "box",
        }),
        created(library.Button, {
          onClick: pair(button),
          "data-probe": "button",
          children: "button",
        }),
        created(library.CloseButton, {
          onClick: pair(close),
          "data-probe": "close",
        }),
        created(library.Toggle, {
          onClick: pair(toggle),
          "data-probe": "toggle",
          children: "toggle",
        }),
        created(library.InputLabel, {
          onMouseDown: pair(label),
          "data-probe": "label",
          children: "label",
        }),
      ],
      host,
    );
    try {
      await userEvent.click(host.querySelector('[data-probe="box"]') as HTMLElement);
      await userEvent.click(host.querySelector('[data-probe="button"]') as HTMLElement);
      await userEvent.click(host.querySelector('[data-probe="close"]') as HTMLElement);
      await userEvent.click(host.querySelector('[data-probe="toggle"]') as HTMLElement);
      await userEvent.click(host.querySelector('[data-probe="label"]') as HTMLElement);
      expect(box.length).toBeGreaterThan(0);
      expect(button).toEqual(box);
      expect(close).toEqual(box);
      expect(toggle).toEqual(box);
      expect(label[0]).toEqual(box[0]);
    } finally {
      dispose();
      host.remove();
    }
  },
);
