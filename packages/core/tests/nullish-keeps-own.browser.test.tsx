import { createComponent, render } from "@solidjs/web";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { portalHost } from "#/tests/portal-host.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal } = (await import("#/dist/index.js")) as typeof Library;
const created = createComponent as (component: unknown, props: object) => never;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function mounted(view: () => unknown) {
  const host = portalHost();
  const dispose = render(view as never, host);
  return {
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test.each([undefined, null])(
  "an open Modal whose Modal.Title has id %s is named by that title",
  async (id) => {
    using _ = mounted(() =>
      created(Modal.Root, {
        opened: true,
        transitionProps: { duration: 0 },
        get children() {
          return created(Modal.Content, {
            get children() {
              return created(Modal.Title, { id, children: "My title" });
            },
          });
        },
      }),
    );
    await expect.poll(() => document.querySelector("[role=dialog]")).not.toBeNull();
    const named = document.querySelector("[role=dialog]")?.getAttribute("aria-labelledby") ?? "";
    expect(document.getElementById(named)?.textContent).toBe("My title");
  },
);

test.each([undefined, null])(
  "an open Modal whose closeButtonProps give aria-label %s keeps its close button named Close",
  async (value) => {
    using _ = mounted(() =>
      created(Modal, {
        opened: true,
        label: "Dialog",
        children: "Body",
        transitionProps: { duration: 0 },
        closeButtonProps: { "aria-label": value },
      }),
    );
    await expect.poll(() => document.querySelector("[data-slot=dialog-close]")).not.toBeNull();
    expect(document.querySelector("[data-slot=dialog-close]")?.getAttribute("aria-label")).toBe(
      "Close",
    );
  },
);
