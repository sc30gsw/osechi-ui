import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { computedAs } from "#/spec/fixtures.ts";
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

test.each([
  ["oval", 750, [0]],
  ["bars", 1200, [-240, -120, 0]],
  ["dots", 800, [0, 400, 0]],
] as const)(
  "each piece of the %s takes %d milliseconds for one round, and they start after %j milliseconds",
  (type, duration, delays) => {
    const root = mounted(() => <Loader type={type} />);
    const timings = root
      .getAnimations({ subtree: true })
      .map(({ effect }) => effect?.getTiming())
      .map((timing) => ({ duration: timing?.duration, delay: timing?.delay }));
    expect(timings).toEqual(delays.map((delay) => ({ duration, delay })));
  },
);

test("a button given as children can be clicked, and the root is as wide as its container", () => {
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
  expect(width, "the button's width").toBeLessThan(600);
  expect(root.getBoundingClientRect().width, "the root's width").toBe(600);
});

test("a custom loader is the root: it takes the ref, the class, the variables, the name and a press", () => {
  let presses = 0;
  let given: unknown;
  const root = mounted(() => (
    <Loader
      ref={(element) => (given = element)}
      type="text"
      loaders={{ text: (props) => <strong {...props}>Working on it</strong> }}
      class="mine"
      size="xl"
      onClick={() => (presses += 1)}
    />
  ));
  expect(root.localName, "the root").toBe("strong");
  expect(given, "the ref").toBe(root);
  expect(root.classList.contains("mine"), "the class").toBe(true);
  expect(
    computedAs("width", getComputedStyle(root).getPropertyValue("--loader-size")),
    "the size",
  ).toBe("40px");
  expect(root.getAttribute("role"), "the role").toBe("status");
  expect(root.getAttribute("aria-label"), "the name").toBe("Loading");
  root.click();
  expect(presses, "presses").toBe(1);
});

test("a custom loader that ignores its props is drawn with no role and no name", () => {
  const root = mounted(() => (
    <Loader type="text" loaders={{ text: () => <strong>Working</strong> }} />
  ));
  expect(root.outerHTML).toBe("<strong>Working</strong>");
});

test.each(types)(
  "a custom loader that renders the default %s with its props draws what type draws",
  (type) => {
    const Shape = Loader.defaultLoaders[type];
    const read = (root: HTMLElement) => ({
      markup: root.innerHTML,
      root: getComputedStyle(root).width,
      moving: moving(root),
    });
    for (const unstyled of [false, true]) {
      const wrapped = mounted(() => (
        <Loader
          type="mine"
          loaders={{ mine: (props) => <Shape {...props} /> }}
          size="50%"
          unstyled={unstyled}
        />
      ));
      const plain = mounted(() => <Loader type={type} size="50%" unstyled={unstyled} />);
      expect(read(wrapped), unstyled ? "unstyled" : "styled").toEqual(read(plain));
      expect(moving(plain), "moving").toBe(!unstyled);
    }
  },
);

test.each(types)(
  "a custom loader that hands the default %s only the class and the style takes a percentage once",
  (type) => {
    const Shape = Loader.defaultLoaders[type];
    const wrapped = mounted(() => (
      <Loader
        type="mine"
        loaders={{ mine: (props) => <Shape class={props.class} style={props.style} /> }}
        size="50%"
      />
    ));
    const [drawing] = wrapped.children;
    expect(getComputedStyle(wrapped).width, "the root").toBe("300px");
    expect(getComputedStyle(drawing).width, "the drawing").toBe("300px");
  },
);

test("a default loader given back under another built-in type is drawn there", () => {
  const root = mounted(() => (
    <Loader type="oval" loaders={{ oval: Loader.defaultLoaders.bars }} size="50%" />
  ));
  expect(root.querySelectorAll("rect"), "the bars").toHaveLength(3);
  expect(root.getBoundingClientRect().width, "the root's width").toBe(300);
});

test("a new built-in type keeps the root, so the status region stays the same element", () => {
  const [type, setType] = createSignal<(typeof types)[number]>("oval");
  const root = mounted(() => <Loader type={type()} />);
  setType("bars");
  flush();
  expect(root.isConnected, "the root").toBe(true);
  expect(root.querySelectorAll("rect"), "the bars").toHaveLength(3);
});

test.each(types)("an unstyled %s is as large as a styled one, not as its container", (type) => {
  const width = (unstyled: boolean) => {
    const drawing = mounted(() => <Loader type={type} unstyled={unstyled} />).querySelector("svg");
    if (drawing === null) throw new Error("the Loader draws no built-in shape");
    return getComputedStyle(drawing).width;
  };
  expect(width(true), "unstyled").toBe(width(false));
});
