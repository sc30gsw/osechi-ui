import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { atRest, ended, endsByHand, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { holdBackStartedTransitions } from "#/tests/unstarted-transition.ts";

const { Collapse } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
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

const movedFor = (element: HTMLElement) => [
  ...new Set(element.getAnimations().map(({ effect }) => effect?.getTiming().duration)),
];

test("expanding animates the height from zero to the content's over transitionDuration, then leaves it to the content", async () => {
  using collapse = mounted({ transitionDuration: endsByHand });
  expect(collapse.root().checkVisibility(), "collapsed").toBe(false);

  collapse.expand(true);
  expect(collapse.calls, "at the change").toEqual(["start"]);
  await heldPartway(collapse.root());
  const height = collapse.size("height");
  expect(height, "partway").toBeGreaterThan(0);
  expect(height, "partway").toBeLessThan(contentSize);
  expect(getComputedStyle(collapse.root()).overflow, "clipped while it moves").toBe("clip");
  expect(movedFor(collapse.root()), "for as long as given").toEqual([endsByHand]);

  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.size("height"), "the content's height").toBe(contentSize);
});

test("collapsing animates the height to zero over transitionDuration, then hides the content", async () => {
  using collapse = mounted({ transitionDuration: endsByHand }, true);
  expect(collapse.size("height")).toBe(contentSize);

  collapse.expand(false);
  await heldPartway(collapse.root());
  const height = collapse.size("height");
  expect(height, "partway").toBeGreaterThan(0);
  expect(height, "partway").toBeLessThan(contentSize);
  const opacity = Number(getComputedStyle(collapse.root()).opacity);
  expect(opacity, "fading").toBeLessThan(1);
  expect(movedFor(collapse.root()), "for as long as given").toEqual([endsByHand]);

  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
  expect(collapse.root().checkVisibility(), "hidden").toBe(false);
  expect(collapse.content(), "kept in the document").not.toBeNull();
});

for (const orientation of ["vertical", "horizontal"] as const) {
  test(`an unstyled ${orientation} Collapse keeps its motion both ways, cut while it moves, and is hidden once collapsed`, async () => {
    using collapse = mounted({ unstyled: true, orientation, transitionDuration: endsByHand });
    collapse.host.style.display = "flex";
    const side = orientation === "vertical" ? "height" : "width";
    expect(collapse.root().checkVisibility(), "collapsed").toBe(false);
    for (const expanded of [true, false]) {
      collapse.calls.length = 0;
      collapse.expand(expanded);
      await heldPartway(collapse.root());
      expect(collapse.size(side), "partway").toBeGreaterThan(0);
      expect(collapse.size(side), "partway").toBeLessThan(contentSize);
      expect(Number(getComputedStyle(collapse.root()).opacity), "fading").toBeLessThan(1);
      expect(getComputedStyle(collapse.root()).overflow, "cut").toBe("clip");
      await ended(collapse.root());
      await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
      expect(collapse.root().checkVisibility(), "at rest").toBe(expanded);
    }
  });
}

test('orientation="horizontal" in a row animates the width instead of the height', async () => {
  using collapse = mounted({ orientation: "horizontal", transitionDuration: endsByHand });
  collapse.host.style.display = "flex";
  collapse.expand(true);
  await heldPartway(collapse.root());
  const width = collapse.size("width");
  expect(width, "partway").toBeGreaterThan(0);
  expect(width, "partway").toBeLessThan(contentSize);
  await ended(collapse.root());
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
  using collapse = mounted({ transitionDuration: endsByHand });
  collapse.expand(true);
  await heldPartway(collapse.root());
  collapse.expand(false);
  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "start", "end"]);
  await atRest();
  expect(collapse.calls, "no late end").toEqual(["start", "start", "end"]);
  expect(collapse.root().checkVisibility(), "hidden").toBe(false);
});

test("keepMounted={false} removes the content once the collapse ends", async () => {
  using collapse = mounted({ keepMounted: false, transitionDuration: endsByHand }, true);
  collapse.expand(false);
  await heldPartway(collapse.root());
  expect(collapse.content(), "kept while it moves").not.toBeNull();
  await ended(collapse.root());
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
  await framesDrawn();
  collapse.host.style.display = "";
  await expect.poll(() => collapse.size("height")).toBe(contentSize);
});

test("expanding reports its end only once its transition has run, even when the engine has not yet started that transition when the behaviour asks", async () => {
  const opacities: string[] = [];
  using collapse = mounted({
    onTransitionEnd: () => opacities.push(getComputedStyle(collapse.root()).opacity),
  });
  const element = collapse.root();
  holdBackStartedTransitions(element);

  collapse.expand(true);
  await expect.poll(() => opacities.length, { timeout: 5000 }).toBe(1);
  expect(opacities, "the opacity when the end was reported").toEqual(["1"]);
});

const overflowOf = (collapse: { root: () => HTMLElement }) =>
  getComputedStyle(collapse.root()).overflow;

test("content that reaches past the box is cut while the size moves, and shows again at rest", async () => {
  using collapse = mounted({ transitionDuration: endsByHand }, true);
  expect(overflowOf(collapse), "expanded from the first render").toBe("visible");

  collapse.expand(false);
  expect(overflowOf(collapse), "from the start of the collapse").toBe("clip");
  await heldPartway(collapse.root());
  expect(overflowOf(collapse), "partway").toBe("clip");
  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "end"]);

  collapse.expand(true);
  await heldPartway(collapse.root());
  expect(overflowOf(collapse), "partway to expanded").toBe("clip");
  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "end", "start", "end"]);
  expect(overflowOf(collapse), "expanded").toBe("visible");
});

test("a collapse interrupted by an expand stays cut until the expand ends", async () => {
  using collapse = mounted({ transitionDuration: endsByHand }, true);
  collapse.expand(false);
  await heldPartway(collapse.root());
  collapse.expand(true);
  expect(overflowOf(collapse), "at the turn").toBe("clip");
  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "start", "end"]);
  expect(overflowOf(collapse), "expanded").toBe("visible");
});

test("content that is collapsing takes no focus, and takes it again from the start of an expand", async () => {
  using collapse = mounted({ transitionDuration: endsByHand }, true);
  const control = collapse.root().firstElementChild as HTMLElement;
  control.tabIndex = 0;
  collapse.expand(false);
  await heldPartway(collapse.root());
  control.focus();
  expect(document.activeElement, "while it collapses").not.toBe(control);
  collapse.expand(true);
  control.focus();
  expect(document.activeElement, "while it expands").toBe(control);
});

for (const display of ["flex", "inline-grid"]) {
  test(`a horizontal Collapse given display: ${display} grows from zero, then lays its content out as given`, async () => {
    using collapse = mounted({ orientation: "horizontal", style: { display } });
    collapse.expand(true);
    await expect
      .poll(() => collapse.size("width"))
      .toSatisfy((width: number) => width > 0 && width < contentSize);
    await expect.poll(() => collapse.calls).toEqual(["start", "end"]);
    expect(getComputedStyle(collapse.root()).display, "expanded").toBe(display);
  });
}

function runningTransition(): CSSTransition {
  const probe = document.createElement("div");
  probe.style.cssText = "opacity: 1; transition: opacity 60s";
  document.body.append(probe);
  onTestFinished(() => probe.remove());
  getComputedStyle(probe).getPropertyValue("opacity");
  probe.style.opacity = "0";
  return probe.getAnimations()[0] as CSSTransition;
}

test("a transition that outlives a change made and undone in one task ends none of the changes after it", async () => {
  using collapse = mounted({ transitionDuration: endsByHand });
  const element = collapse.root();
  const late = runningTransition();
  const animationsOf = element.getAnimations.bind(element);
  const setProperty = element.style.setProperty.bind(element.style);
  let outlives = false;
  element.style.setProperty = (name, value, priority) => {
    if (value === "auto") outlives = true;
    setProperty(name, value, priority);
  };
  element.getAnimations = (options) => [...animationsOf(options), ...(outlives ? [late] : [])];
  collapse.expand(true);
  await ended({ getAnimations: animationsOf });
  await expect.poll(() => outlives).toBe(true);
  outlives = false;
  element.style.setProperty = setProperty;

  collapse.expand(false);
  collapse.expand(true);
  late.finish();
  await heldPartway(collapse.root());
  expect(collapse.calls, "while the last change moves").toEqual(["start", "start", "start"]);
  await ended(collapse.root());
  await expect.poll(() => collapse.calls).toEqual(["start", "start", "start", "end"]);
});

test("a Collapse taken away while its transition runs reports no end", async () => {
  const collapse = mounted({ transitionDuration: endsByHand });
  const root = collapse.root();
  holdBackStartedTransitions(root);
  collapse.expand(true);
  await heldPartway(root);
  collapse[Symbol.dispose]();
  await atRest();
  expect(collapse.calls).toEqual(["start"]);
});
