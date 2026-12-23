import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Loader } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const types = ["oval", "bars", "dots"] as const;

function mounted(loader: () => JSX.Element): HTMLElement {
  const host = document.createElement("div");
  host.style.width = "600px";
  document.body.append(host);
  const dispose = render(loader, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const root = host.firstElementChild;
  if (!(root instanceof HTMLElement)) throw new Error("the Loader renders no root");
  return root;
}

const moving = (root: HTMLElement) => root.getAnimations({ subtree: true }).length > 0;

test.each(types)("the %s stands still once the reader asks for less motion", async (type) => {
  const root = mounted(() => <Loader type={type} />);
  expect(moving(root), "with motion").toBe(true);
  onTestFinished(() => commands.emulateReducedMotion(false));
  await commands.emulateReducedMotion(true);
  expect(moving(root), "with less motion").toBe(false);
});

test("a button given as children can be clicked, and the root is as wide as the button", () => {
  let clicks = 0;
  const root = mounted(() => (
    <Loader size="xs">
      <button type="button" onClick={() => (clicks += 1)}>
        Cancel the upload
      </button>
    </Loader>
  ));
  const button = root.querySelector("button");
  if (button === null) throw new Error("the Loader renders no children");
  const { left, top, width, height } = button.getBoundingClientRect();
  document
    .elementFromPoint(left + width / 2, top + height / 2)
    ?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  expect(clicks, "clicks").toBe(1);
  expect(root.getBoundingClientRect().width, "the root's width").toBeCloseTo(width, 0);
});

test.each(types)("an unstyled %s is as large as a styled one, not as its container", (type) => {
  const width = (unstyled: boolean) => {
    const drawing = mounted(() => <Loader type={type} unstyled={unstyled} />).querySelector("svg");
    if (drawing === null) throw new Error("the Loader draws no built-in shape");
    return getComputedStyle(drawing).width;
  };
  expect(width(true), "unstyled").toBe(width(false));
});
