import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;

test("a getRootElement that finds an element inside the provider gives it the scheme when the page mounts", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const found = () => host.querySelector<HTMLElement>("main") ?? undefined;
  const dispose = render(
    () => (
      <OsechiProvider defaultColorScheme="dark" getRootElement={found}>
        <main>Content</main>
      </OsechiProvider>
    ),
    host,
  );
  flush();
  await expect.poll(() => found()?.getAttribute("data-osechi-color-scheme")).toBe("dark");
  dispose();
  host.remove();
});

test("a provider leaves the manager the app gives it as the provider goes off the page", async () => {
  const heard: string[] = [];
  const manager = {
    get: () => "dark" as const,
    set: () => {},
    clear: () => {},
    subscribe: () => void heard.push("subscribe"),
    unsubscribe: () => void heard.push("unsubscribe"),
  };
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <OsechiProvider colorSchemeManager={manager} getRootElement={() => host}>
        Content
      </OsechiProvider>
    ),
    host,
  );
  flush();
  await expect.poll(() => heard).toEqual(["subscribe"]);
  dispose();
  host.remove();
  expect(heard).toEqual(["subscribe", "unsubscribe"]);
});
