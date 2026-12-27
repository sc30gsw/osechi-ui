import { render } from "@solidjs/web";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { Input } from "#/dist/index.js";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const spanOf = (element: Element | null | undefined) => {
  const { top, bottom, width } = element?.getBoundingClientRect() ?? new DOMRect();
  return { top, bottom, width };
};

test.each([
  { bottomSection: "Prices change on Monday" },
  { bottomSection: "Prices change on Monday", size: "xl" },
  { bottomSection: "Prices change on Monday", h: 160 },
  { bottomSection: undefined },
])("the side sections stand beside the field alone, given %o", (props) => {
  const host = document.createElement("div");
  host.style.width = "300px";
  document.body.append(host);
  const dispose = render(
    () => <Input aria-label="Price" leftSection="JPY" rightSection="each" {...props} />,
    host,
  );
  const field = spanOf(host.querySelector("input"));
  expect(field.width).toBe(300);
  for (const side of ["left", "right"]) {
    const section = spanOf(host.querySelector(`[data-position="${side}"]`));
    expect({ top: section.top, bottom: section.bottom }).toEqual({
      top: field.top,
      bottom: field.bottom,
    });
  }
  dispose();
  host.remove();
});
