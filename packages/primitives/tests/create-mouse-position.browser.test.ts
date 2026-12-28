import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createMousePosition } from "#/src/index.ts";
import { area, placedArea } from "#/spec/pointer.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";

test("the real mouse gives its place in the viewport", async () => {
  const element = placedArea();
  const { x, y } = mount(() => createMousePosition());

  await userEvent.hover(element, { position: { x: 30, y: 12 } });
  await expect.poll(() => [x(), y()], engineWait).toEqual([area.left + 30, area.top + 12]);
});
