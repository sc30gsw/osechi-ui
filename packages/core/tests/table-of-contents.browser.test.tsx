import { createSignal } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { TableOfContents } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

test("reinitializeRef can write the function it is given to a signal", () => {
  const [readAgain, setReadAgain] = createSignal<() => void>();
  using _page = shown(() => (
    <TableOfContents reinitializeRef={(reinitialize) => setReadAgain(() => reinitialize)} />
  ));

  expect(readAgain()).toBeTypeOf("function");
});
