import { createComponent, render } from "@solidjs/web";
import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const openings: [string, Record<string, unknown>][] = [
  ["an open attribute among its root's attributes", { attributes: { root: { open: true } } }],
  ["an OPEN attribute among its root's attributes", { attributes: { root: { OPEN: true } } }],
  ["an Open attribute among its root's attributes", { attributes: { root: { Open: true } } }],
  ["a prop:open among its root's attributes", { attributes: { root: { "prop:open": true } } }],
  ["a prop:open prop", { "prop:open": true }],
];

test.each(openings)("a Modal opened with %s is modal, and Escape closes it", async (_, given) => {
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
        children: "Body",
        ...given,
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
