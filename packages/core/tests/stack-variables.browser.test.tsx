import { createComponent, render } from "@solidjs/web";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Stack } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

const laidOut = {
  "--stack-gap": ["row-gap", "21px"],
  "--stack-align": ["align-items", "center"],
  "--stack-justify": ["justify-content", "space-around"],
} as const;

test.for(Object.entries(laidOut))(
  "%s given through vars lays the Stack's children out, over the prop",
  ([variable, [property, value]]) => {
    const host = document.createElement("div");
    document.body.append(host);
    const dispose = render(
      () =>
        createComponent(Stack, {
          gap: "xl",
          align: "baseline",
          justify: "space-between",
          vars: () => ({ root: { [variable]: value } }),
        }),
      host,
    );
    try {
      const [root] = host.children;
      expect(getComputedStyle(root).getPropertyValue(property)).toBe(value);
    } finally {
      dispose();
      host.remove();
    }
  },
);
