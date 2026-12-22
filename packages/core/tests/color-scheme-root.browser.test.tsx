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
