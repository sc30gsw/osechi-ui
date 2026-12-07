import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

test("a Modal opened with an open attribute among its root's attributes is modal, and Escape closes it", async () => {
  const [opened, setOpened] = createSignal(true);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Modal, {
        label: "Dialog",
        get opened() {
          return opened();
        },
        onClose: () => setOpened(false),
        attributes: { root: { open: true } },
        children: "Body",
      }),
    host,
  );
  try {
    const dialog = host.querySelector("dialog");
    await expect.poll(() => dialog?.matches(":modal")).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => dialog?.open).toBe(false);
    expect(opened(), "the app's opened after Escape").toBe(false);
  } finally {
    dispose();
    host.remove();
  }
});
