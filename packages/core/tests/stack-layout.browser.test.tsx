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

function readStack<Read>(
  props: Library.StackProps,
  read: (root: Element, parent: Element) => Read,
): Read {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => createComponent(Stack, props), host);
  try {
    return read(host.children[0], host);
  } finally {
    dispose();
    host.remove();
  }
}

const laidOut = {
  "--stack-gap": ["row-gap", "21px"],
  "--stack-align": ["align-items", "center"],
  "--stack-justify": ["justify-content", "space-around"],
} as const;

test.for(Object.entries(laidOut))(
  "%s given through vars lays the Stack's children out, over the prop",
  ([variable, [property, value]]) => {
    const drawn = readStack(
      {
        gap: "xl",
        align: "baseline",
        justify: "space-between",
        vars: () => ({ root: { [variable]: value } }),
      },
      (root) => getComputedStyle(root).getPropertyValue(property),
    );
    expect(drawn).toBe(value);
  },
);

test("a Stack as wide as its parent stays inside it when it has padding", () => {
  const overflow = readStack(
    { w: "100%", p: 20 },
    (root, parent) => root.getBoundingClientRect().right - parent.getBoundingClientRect().right,
  );
  expect(overflow).toBe(0);
});
