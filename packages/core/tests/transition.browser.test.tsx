import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Button, OsechiProvider, Transition } = (await import("#/dist/index.js")) as typeof Library;

const duration = 300;

function mounted(given: Partial<Library.TransitionProps> = {}) {
  const [shown, setShown] = createSignal(false);
  const calls: string[] = [];
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <Transition
        mounted={shown()}
        duration={duration}
        onEnter={() => calls.push("enter")}
        onEntered={() => calls.push("entered")}
        onExit={() => calls.push("exit")}
        onExited={() => calls.push("exited")}
        {...given}
      >
        {(style) => (
          <div data-testid="child" style={style()}>
            Content
          </div>
        )}
      </Transition>
    ),
    host,
  );
  const child = () => host.querySelector<HTMLElement>("[data-testid=child]");
  const opacities: string[] = [];
  const observer = new MutationObserver(() => {
    const opacity = child()?.style.opacity;
    if (opacity !== undefined && opacity !== opacities.at(-1)) opacities.push(opacity);
  });
  observer.observe(host, { subtree: true, childList: true, attributes: true });
  return {
    calls,
    opacities,
    child,
    show: (value: boolean) => {
      setShown(value);
      flush();
    },
    [Symbol.dispose]() {
      observer.disconnect();
      dispose();
      host.remove();
    },
  };
}

test("a Transition enters from its out styles to its in styles, then calls onEntered once the duration has passed", async () => {
  using transition = mounted();
  expect(transition.child()).toBeNull();

  transition.show(true);
  await expect.poll(() => transition.calls).toEqual(["enter"]);
  const entering = transition.child();
  expect(entering?.style.transitionDuration).toBe(`${duration}ms`);
  await expect.poll(() => transition.calls).toEqual(["enter", "entered"]);
  expect(transition.opacities, "out, then in").toEqual(["0", "1"]);
  expect(transition.child(), "the same child throughout").toBe(entering);
});

test("a Transition exits to its out styles and removes its child once the exit duration has passed", async () => {
  using transition = mounted();
  transition.show(true);
  await expect.poll(() => transition.calls).toEqual(["enter", "entered"]);

  transition.show(false);
  await expect.poll(() => transition.calls).toContain("exit");
  expect(transition.child()?.style.opacity).toBe("0");
  await expect.poll(() => transition.child()).toBeNull();
  expect(transition.calls).toEqual(["enter", "entered", "exit", "exited"]);
});

test("a Transition shown again before its exit ends keeps its child and enters again", async () => {
  using transition = mounted({ exitDuration: 400 });
  transition.show(true);
  await expect.poll(() => transition.calls).toEqual(["enter", "entered"]);
  const child = transition.child();

  transition.show(false);
  await expect.poll(() => transition.calls).toContain("exit");
  transition.show(true);
  await expect.poll(() => transition.calls.at(-1)).toBe("entered");
  expect(transition.calls).not.toContain("exited");
  expect(transition.child()).toBe(child);
  expect(child?.style.opacity).toBe("1");
});

test("a Transition with keepMounted hides its child with display none once it has exited", async () => {
  using transition = mounted({ keepMounted: true });
  expect(transition.child()?.style.display).toBe("none");

  transition.show(true);
  await expect.poll(() => transition.calls).toEqual(["enter", "entered"]);
  expect(transition.child()?.style.display).toBe("");
  transition.show(false);
  await expect.poll(() => transition.child()?.style.display).toBe("none");
});

function timedByHand() {
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"],
  });
  onTestFinished(() => void vi.useRealTimers());
}

test("a Transition waits its enter delay before it starts", async () => {
  timedByHand();
  using transition = mounted({ enterDelay: 150 });
  transition.show(true);
  await vi.advanceTimersByTimeAsync(60);
  expect(transition.child(), "still waiting").toBeNull();
  await vi.advanceTimersByTimeAsync(200 + duration);
  expect(transition.calls).toEqual(["enter", "entered"]);
});

test("a Transition flipped back before it starts mounts nothing and calls no handler", async () => {
  timedByHand();
  using transition = mounted();
  transition.show(true);
  transition.show(false);
  await vi.advanceTimersByTimeAsync(duration + 100);
  expect(transition.child()).toBeNull();
  expect(transition.calls).toEqual([]);
});

test("a Transition flipped back within its enter delay mounts nothing and calls no handler", async () => {
  timedByHand();
  using transition = mounted({ enterDelay: 200 });
  transition.show(true);
  await vi.advanceTimersByTimeAsync(60);
  transition.show(false);
  await vi.advanceTimersByTimeAsync(200 + duration);
  expect(transition.child()).toBeNull();
  expect(transition.calls).toEqual([]);
});

test("a Transition shown again within its exit delay keeps its child entered and calls no handler", async () => {
  timedByHand();
  using transition = mounted({ exitDelay: 200 });
  transition.show(true);
  await vi.advanceTimersByTimeAsync(duration + 150);
  transition.calls.length = 0;
  transition.show(false);
  await vi.advanceTimersByTimeAsync(60);
  transition.show(true);
  await vi.advanceTimersByTimeAsync(200 + duration);
  expect(transition.child()?.style.opacity).toBe("1");
  expect(transition.calls).toEqual([]);
});

function heldFrames() {
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => frames.push(callback));
  onTestFinished(() => void vi.unstubAllGlobals());
  return () => {
    for (const callback of frames.splice(0)) callback(performance.now());
    flush();
  };
}

test("a Transition shows its out styles in the first frame after mounted changes and moves in the second", () => {
  const nextFrame = heldFrames();
  using transition = mounted();
  transition.show(true);
  expect(transition.child()).toBeNull();
  nextFrame();
  expect(transition.child()?.style.opacity).toBe("0");
  expect(transition.calls).toEqual([]);
  nextFrame();
  expect(transition.child()?.style.opacity).toBe("1");
  expect(transition.calls).toEqual(["enter"]);
});

test("a Transition of duration 0 calls its handlers where the page draws no frame", async () => {
  heldFrames();
  using transition = mounted({ duration: 0 });
  transition.show(true);
  expect(transition.child()).not.toBeNull();
  await Promise.resolve();
  expect(transition.calls).toEqual(["enter", "entered"]);
});

test("a Transition with an exitDuration of 0 and an exitDelay keeps its child's styles until the delay ends", async () => {
  using transition = mounted({ duration: 40, exitDuration: 0, exitDelay: 60 });
  transition.show(true);
  await expect.poll(() => transition.calls).toEqual(["enter", "entered"]);
  transition.show(false);
  expect(transition.child()?.style.opacity).toBe("1");
  expect(transition.child()?.style.transitionDuration).toBe("40ms");
  await expect.poll(() => transition.child()).toBeNull();
});

test("a Transition given an empty timing function declares the default one", async () => {
  using transition = mounted({ timingFunction: "" });
  transition.show(true);
  await expect.poll(() => transition.child()?.style.transitionTimingFunction).toMatch(/^var\(/);
});

test("Button loader applies pre-entering opacity 0 before entering when loading flips from false to true", async () => {
  const [busy, setBusy] = createSignal(false);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <Button loading={busy()}>Save</Button>, host);
  const opacities: string[] = [];
  const observer = new MutationObserver(() => {
    const span = host.querySelector<HTMLElement>(".osechi-Button-loader > span");
    const opacity = span?.style.opacity;
    if (opacity !== undefined && opacity !== "" && opacity !== opacities.at(-1)) {
      opacities.push(opacity);
    }
  });
  observer.observe(host, { subtree: true, childList: true, attributes: true });
  try {
    setBusy(true);
    flush();
    await expect.poll(() => opacities).toEqual(["0", "1"]);
  } finally {
    observer.disconnect();
    dispose();
    host.remove();
  }
});

test("a theme's defaults of Transition leave the loader of a Button as it is", async () => {
  const [busy, setBusy] = createSignal(false);
  const heard: string[] = [];
  const theme: Library.OsechiTheme = {
    components: {
      Transition: {
        defaultProps: {
          enterDelay: 60_000,
          exitDelay: 60_000,
          exitDuration: 60_000,
          onEnter: () => heard.push("enter"),
          onExit: () => heard.push("exit"),
        },
      },
    },
  };
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () => (
      <OsechiProvider theme={theme}>
        <Button loading={busy()}>Save</Button>
      </OsechiProvider>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const loader = () => host.querySelector(".osechi-Button-loader > span");

  setBusy(true);
  await expect.poll(() => loader()?.checkVisibility()).toBe(true);
  setBusy(false);
  await expect.poll(loader).toBeNull();
  expect(heard, "the theme's handlers").toEqual([]);
});

test("a Transition named another than fade moves as its name says", () => {
  const nextFrame = heldFrames();
  using transition = mounted({ transition: "slide-left" });
  transition.show(true);
  nextFrame();
  expect(transition.child()?.style.transform).toBe("translateX(100%)");
});

test("a Transition whose app hides it again as it starts shows nothing of its enter styles", () => {
  const nextFrame = heldFrames();
  const hides = { now: () => undefined as void };
  using transition = mounted({ onEnter: () => hides.now() });
  hides.now = () => transition.show(false);
  transition.show(true);
  nextFrame();
  nextFrame();
  expect(transition.child()?.style.opacity).toBe("0");
});

test("a Transition flipped while the page it comes with still loads shows what mounted says once it has loaded", async () => {
  const load = Promise.withResolvers<string>();
  const [shown, setShown] = createSignal(false);
  const host = document.createElement("div");
  document.body.append(host);
  const Later = () => {
    const text = createMemo(() => load.promise);
    return (
      <>
        <p>{text()}</p>
        <Transition mounted={shown()} duration={0}>
          {(style) => (
            <div data-testid="child" style={style()}>
              Content
            </div>
          )}
        </Transition>
        <Transition mounted={shown()} duration={20}>
          {(style) => (
            <div data-testid="moving" style={style()}>
              Content
            </div>
          )}
        </Transition>
      </>
    );
  };
  const dispose = render(
    () => (
      <Loading fallback="...">
        <Later />
      </Loading>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  setShown(true);
  flush();
  load.resolve("Loaded");
  await expect.poll(() => host.querySelector("p")?.textContent).toBe("Loaded");
  expect(host.querySelector("[data-testid=child]")).not.toBeNull();
  await expect.poll(() => host.querySelector("[data-testid=moving]")).not.toBeNull();
});
