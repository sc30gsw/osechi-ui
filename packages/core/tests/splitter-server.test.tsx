import { renderToString } from "@solidjs/web";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { Splitter } from "#/dist/index.js";

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

test("the server draws each pane at its first size, a pane in pixels after it counted, so nothing moves on hydration", () => {
  const splitterRef = vi.fn();
  const html = renderToString(() => (
    <Splitter splitterRef={splitterRef}>
      <Splitter.Pane defaultSize={100}>Editor</Splitter.Pane>
      <Splitter.Pane defaultSize="200px">Files</Splitter.Pane>
    </Splitter>
  ));

  expect([...html.matchAll(/flex-grow:\s*(\d+)/g)].map(([, grow]) => grow)).toEqual(["100", "0"]);
  expect(html).toMatch(/flex-basis:\s*200px/);
  expect(html.match(/role="separator"/g)).toHaveLength(1);
  expect(html.indexOf("Editor")).toBeLessThan(html.indexOf('role="separator"'));
  expect(html.indexOf("Files")).toBeGreaterThan(html.indexOf('role="separator"'));
  expect(splitterRef).not.toHaveBeenCalled();
});
