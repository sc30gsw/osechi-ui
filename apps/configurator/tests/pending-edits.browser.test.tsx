import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import { customChoice } from "#/src/controls.tsx";
import { mountConfigurator } from "#/tests/support/mount.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

let gate: SolidDiagnosticsGate;

beforeAll(linkLibraryStylesheets);

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("a configurator disposed after a custom colour was chosen and not typed raises no Solid diagnostic", async () => {
  const made = mountConfigurator("Button");
  try {
    await userEvent.click(
      page
        .elementLocator(made.host)
        .getByRole("group", { name: "color", exact: true })
        .getByRole("radio", { name: customChoice, exact: true }),
    );
    flush();
  } finally {
    made.dispose();
  }
  flush();
});
