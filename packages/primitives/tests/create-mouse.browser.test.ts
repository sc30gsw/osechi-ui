import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createMouse } from "#/src/index.ts";
import { placedArea } from "#/spec/pointer.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";

test("the real mouse gives its place in the element, also over a child, and 0, 0 once it leaves with resetOnExit", async () => {
  const element = placedArea();
  const child = box("child", element);
  Object.assign(child.style, { position: "absolute", left: "100px", top: "50px" });
  const away = box("away");
  away.style.marginTop = "300px";
  const { ref, x, y } = mount(() => createMouse<HTMLElement>({ resetOnExit: true }));
  ref(element);
  flush();

  await userEvent.hover(element, { position: { x: 30, y: 12 } });
  await expect.poll(() => [x(), y()], engineWait).toEqual([30, 12]);
  await userEvent.hover(child, { position: { x: 1, y: 2 } });
  await expect.poll(() => [x(), y()], engineWait).toEqual([101, 52]);
  await userEvent.hover(away);
  await expect.poll(() => [x(), y()], engineWait).toEqual([0, 0]);
});
