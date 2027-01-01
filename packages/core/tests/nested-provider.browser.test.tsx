import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { createColorScheme, OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;

const disposals: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposals.splice(0)) dispose();
  localStorage.clear();
});

test.each([0, 1])(
  "a change of the scheme on <html> stops the page's transitions in one style, with %d providers inside the one that owns it",
  async (inside) => {
    let scheme: ReturnType<typeof createColorScheme> | undefined;
    const Probe = () => {
      scheme = createColorScheme();
      return null;
    };
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () => (
        <OsechiProvider defaultColorScheme="light">
          {inside === 0 ? (
            <Probe />
          ) : (
            <OsechiProvider>
              <Probe />
            </OsechiProvider>
          )}
        </OsechiProvider>
      ),
      host,
    );
    disposals.push(() => {
      dispose();
      host.remove();
    });
    flush();
    expect(document.documentElement.getAttribute("data-osechi-color-scheme")).toBe("light");

    scheme?.setColorScheme("dark");
    flush();

    expect(document.querySelectorAll('style[data-osechi-rules="transition-stop"]')).toHaveLength(1);
    await expect
      .poll(() => document.documentElement.getAttribute("data-osechi-color-scheme"))
      .toBe("dark");
  },
);
