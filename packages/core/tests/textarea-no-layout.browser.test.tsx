import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Textarea } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const drawn = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

const lines = (count: number) =>
  Array.from({ length: count }, (_, at) => `line ${at + 1}`).join("\n");

function mountedOnAHiddenPage(): HTMLTextAreaElement {
  document.body.style.display = "none";
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <Textarea aria-label="Notes" autosize placeholder={lines(4)} />,
    host,
  );
  cleanups.push(() => {
    dispose();
    host.remove();
    document.body.style.removeProperty("display");
  });
  flush();
  return host.querySelector("textarea") as HTMLTextAreaElement;
}

test("an autosize Textarea with a placeholder renders in an environment with no layout and no document.fonts", async () => {
  Object.defineProperty(document, "fonts", { configurable: true, value: undefined });
  cleanups.push(() => Reflect.deleteProperty(document, "fonts"));
  const area = mountedOnAHiddenPage();
  await drawn();
  expect(area.isConnected).toBe(true);
  expect(area.placeholder).toBe(lines(4));
});

test("an autosize Textarea on a page that is hidden as it mounts gets no height from a script once the page is shown", async () => {
  const area = mountedOnAHiddenPage();
  await drawn();
  document.body.style.removeProperty("display");
  await drawn();
  await drawn();
  expect(area.getAttribute("style")).not.toContain("height: ");
  area.value = lines(9);
  expect(area.scrollHeight - area.clientHeight, "cut off").toBeLessThanOrEqual(0);
});
