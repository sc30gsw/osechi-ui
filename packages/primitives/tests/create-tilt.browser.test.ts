import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createTilt } from "#/src/index.ts";
import { placedArea } from "#/spec/pointer.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";

test("the real mouse tilts the element from its centre, and leaving it makes it level", async () => {
  const element = placedArea();
  const away = box("away");
  away.style.marginTop = "300px";
  const { ref, roll, tilt } = mount(() => createTilt<HTMLElement>());
  ref(element);
  flush();

  await userEvent.hover(element, { position: { x: 150, y: 25 } });
  await expect.poll(() => [roll(), tilt()], engineWait).toEqual([0.25, 0.25]);
  await userEvent.hover(away);
  await expect.poll(() => [roll(), tilt()], engineWait).toEqual([0, 0]);
});

test("with trackWindow, an element in a frame follows the mouse of the frame's window", () => {
  const frame = document.createElement("iframe");
  document.body.append(frame);
  const [page, view] = [frame.contentDocument, frame.contentWindow];
  if (!page || !view) throw new Error("the frame has no page");
  const element = page.createElement("div");
  element.style.cssText = "position: absolute; inset: 0 auto auto 0; width: 200px; height: 100px";
  page.body.append(element);
  const { ref, roll, tilt } = mount(() => createTilt<HTMLElement>({ trackWindow: true }));
  ref(element);
  flush();

  view.dispatchEvent(new MouseEvent("mousemove", { clientX: 150, clientY: 25 }));
  flush();
  expect([roll(), tilt()]).toEqual([0.25, 0.25]);
});
