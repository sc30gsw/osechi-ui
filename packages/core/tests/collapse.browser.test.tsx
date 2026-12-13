import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Collapse } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded) => {
  stylesheet.addEventListener("load", loaded);
  document.head.append(stylesheet);
});

const duration = 300;
const contentSize = 120;

function mounted(given: Partial<Library.CollapseProps> = {}, expanded = false) {
  const [shown, setShown] = createSignal(expanded);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  let givenRef: HTMLDivElement | undefined;
  const dispose = render(
    () => (
      <Collapse
        expanded={shown()}
        transitionDuration={duration}
        transitionTimingFunction="linear"
        onTransitionStart={() => calls.push("start")}
        onTransitionEnd={() => calls.push("end")}
        ref={(element: HTMLDivElement) => {
          givenRef = element;
        }}
        {...given}
      >
        <div
          data-testid="content"
          style={{ height: `${contentSize}px`, width: `${contentSize}px` }}
        >
          Content
        </div>
      </Collapse>
    ),
    host,
  );
  const root = () => host.firstElementChild as HTMLElement;
  return {
    host,
    calls,
    root,
    ref: () => givenRef,
    content: () => host.querySelector<HTMLElement>("[data-testid=content]"),
    size: (property: "height" | "width") => Number.parseFloat(getComputedStyle(root())[property]),
    expand: (value: boolean) => {
      setShown(value);
      flush();
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const halfway = () => new Promise((resolve) => setTimeout(resolve, duration / 2));

test("expanding animates the height from zero to the content's over transitionDuration, then leaves it to the content", async () => {
  using collapse = mounted();
  expect(collapse.root().checkVisibility(), "collapsed").toBe(false);

  collapse.expand(true);
  expect(collapse.calls, "at the change").toEqual(["start"]);
  await halfway();
  const height = collapse.size("height");
  expect(height, "partway").toBeGreaterThan(0);
  expect(height, "partway").toBeLessThan(contentSize);
  expect(getComputedStyle(collapse.root()).overflow, "clipped while it moves").toBe("clip");

  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.size("height"), "the content's height").toBe(contentSize);
});

test("collapsing animates the height to zero over transitionDuration, then hides the content", async () => {
  using collapse = mounted({}, true);
  expect(collapse.size("height")).toBe(contentSize);

  collapse.expand(false);
  await halfway();
  const height = collapse.size("height");
  expect(height, "partway").toBeGreaterThan(0);
  expect(height, "partway").toBeLessThan(contentSize);
  const opacity = Number(getComputedStyle(collapse.root()).opacity);
  expect(opacity, "fading").toBeLessThan(1);

  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.root().checkVisibility(), "hidden").toBe(false);
  expect(collapse.content(), "kept in the document").not.toBeNull();
});

test('orientation="horizontal" in a row animates the width instead of the height', async () => {
  using collapse = mounted({ orientation: "horizontal" });
  collapse.host.style.display = "flex";
  collapse.expand(true);
  await halfway();
  const width = collapse.size("width");
  expect(width, "partway").toBeGreaterThan(0);
  expect(width, "partway").toBeLessThan(contentSize);
  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.size("width"), "the content's width").toBe(contentSize);
});

test("transitionDuration={0} applies the end style at once and forwards the ref", async () => {
  using collapse = mounted({ transitionDuration: 0 });
  expect(collapse.ref(), "the ref").toBe(collapse.root());
  collapse.expand(true);
  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.size("height"), "the content's height").toBe(contentSize);
  collapse.expand(false);
  await expect.poll(() => collapse.calls).toEqual(["start", "end", "start", "end"]);
  expect(collapse.root().checkVisibility(), "hidden").toBe(false);
});

test("a change of expanded made back before its transition ends starts again and ends once", async () => {
  using collapse = mounted();
  collapse.expand(true);
  await halfway();
  collapse.expand(false);
  await expect.poll(() => collapse.calls).toEqual(["start", "start", "end"]);
  await new Promise((resolve) => setTimeout(resolve, duration));
  expect(collapse.calls, "no late end").toEqual(["start", "start", "end"]);
  expect(collapse.root().checkVisibility(), "hidden").toBe(false);
});

test("keepMounted={false} removes the content once the collapse ends", async () => {
  using collapse = mounted({ keepMounted: false }, true);
  collapse.expand(false);
  await halfway();
  expect(collapse.content(), "kept while it moves").not.toBeNull();
  await expect.poll(() => collapse.content()).toBeNull();
  collapse.expand(true);
  expect(collapse.content(), "rendered again").not.toBeNull();
});

for (const given of [{ keepMounted: false }, { keepMountedMode: "display-none" as const }]) {
  test(`${JSON.stringify(given)} grows from zero to its size and not at once when it expands`, async () => {
    using collapse = mounted(given);
    collapse.expand(true);
    await expect
      .poll(() => collapse.size("height"))
      .toSatisfy((height: number) => height > 0 && height < contentSize);
    await expect.poll(() => collapse.size("height")).toBe(contentSize);
  });
}

test("content expanded while an ancestor hides it shows at its full height once the ancestor shows", async () => {
  using collapse = mounted();
  collapse.host.style.display = "none";
  collapse.expand(true);
  await new Promise((resolve) => setTimeout(resolve, duration + 100));
  collapse.host.style.display = "";
  await expect.poll(() => collapse.size("height")).toBe(contentSize);
});

test("expanding reports its end only once its transition has run, even when the engine has not yet started that transition when the behaviour asks", async () => {
  const opacities: string[] = [];
  using collapse = mounted({
    onTransitionEnd: () => opacities.push(getComputedStyle(collapse.root()).opacity),
  });
  const element = collapse.root();
  let seen = true;
  const animationsOf = element.getAnimations.bind(element);
  const removeAttribute = element.removeAttribute.bind(element);
  const computed = window.getComputedStyle;
  element.getAnimations = (options) => (seen ? animationsOf(options) : []);
  element.removeAttribute = (name) => {
    if (name === "data-starting-style") seen = false;
    removeAttribute(name);
  };
  window.getComputedStyle = (target, pseudo) => {
    if (target === element) seen = true;
    return computed(target, pseudo);
  };

  collapse.expand(true);
  await expect.poll(() => opacities.length, { timeout: 5000 }).toBe(1);
  window.getComputedStyle = computed;
  expect(opacities, "the opacity when the end was reported").toEqual(["1"]);
});
