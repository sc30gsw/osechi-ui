import { createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { page as browserPage, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

function mounted(initial: boolean, onClose: () => void = () => undefined) {
  const [opened, setOpened] = createSignal(initial);
  const closed: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Modal, {
        label: "Dialog",
        get opened() {
          return opened();
        },
        onClose: () => {
          closed.push("closed");
          setOpened(false);
          onClose();
        },
        children: "Body",
      }),
    host,
  );
  return {
    host,
    opened,
    setOpened,
    closed,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const content = (host: HTMLElement) => host.querySelector<HTMLElement>("[role=dialog]");

test("an open Modal is a dialog named by its label, and Escape closes it once", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  expect(content(page.host)?.getAttribute("aria-modal")).toBe("true");
  expect(content(page.host)?.getAttribute("aria-labelledby")).toBe(
    page.host.querySelector("h2")?.id,
  );
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(false);
});

test("the close button closes the Modal and a press inside it does not", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  await userEvent.click(page.host.querySelector("h2") as HTMLElement);
  expect(page.opened()).toBe(true);
  await userEvent.click(page.host.querySelector("button") as HTMLElement);
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

test("a press on the overlay closes the Modal", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  const overlay = page.host.querySelector("[data-slot=dialog-backdrop]") as HTMLElement;
  await browserPage.elementLocator(overlay).click({ position: { x: 2, y: 2 } });
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

test("the app opening and closing the Modal calls no onClose", async () => {
  using page = mounted(false);
  expect(content(page.host)?.matches(":popover-open") ?? false).toBe(false);
  page.setOpened(true);
  flush();
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  page.setOpened(false);
  flush();
  await expect.poll(() => content(page.host)?.matches(":popover-open") ?? false).toBe(false);
  expect(page.closed).toEqual([]);
});
