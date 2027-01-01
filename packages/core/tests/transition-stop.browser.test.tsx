import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { OsechiProvider, createColorScheme } = (await import("#/dist/index.js")) as typeof Library;

const stopRule = 'style[data-osechi-rules="transition-stop"]';
const stylesheet = document.createElement("link");
const fading = document.createElement("style");
fading.textContent =
  ".fade{background-color:rgb(255,255,255);transition:background-color 3s}[data-osechi-color-scheme=dark] .fade{background-color:rgb(0,0,0)}";

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet, fading);
  await loaded;
});

afterAll(() => {
  stylesheet.remove();
  fading.remove();
});

const hosts: HTMLElement[] = [];
const disposals: (() => void)[] = [];

function mounted(view: (host: HTMLElement) => unknown): HTMLElement {
  const host = document.createElement("div");
  document.body.append(host);
  hosts.push(host);
  disposals.push(render(() => view(host) as never, host));
  flush();
  return host;
}

afterEach(() => {
  for (const dispose of disposals.splice(0)) dispose();
  for (const host of hosts.splice(0)) host.remove();
});

function inMemory() {
  let held: "light" | "dark" | "auto" | undefined;
  return {
    get: (fallback: "light" | "dark" | "auto") => held ?? fallback,
    set: (value: "light" | "dark" | "auto") => {
      held = value;
    },
    clear: () => {
      held = undefined;
    },
    subscribe: () => {},
    unsubscribe: () => {},
  };
}

type Controls = ReturnType<typeof createColorScheme>;

function scene(options: Parameters<typeof createColorScheme>[0] = {}) {
  let controls: Controls | undefined;
  function Probe() {
    controls = createColorScheme(options);
    return <div class="fade" data-fade />;
  }
  const host = mounted((root) => (
    <OsechiProvider colorSchemeManager={inMemory()} getRootElement={() => root}>
      <Probe />
    </OsechiProvider>
  ));
  const change = () => {
    controls?.setColorScheme("dark");
    flush();
  };
  const fade = () => getComputedStyle(host.querySelector("[data-fade]") as HTMLElement);
  return { change, fade, host };
}

test(
  "a change of the scheme turns transitions off until after the browser applies it, so a box does not fade, and turns them on after the window",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const { change, fade, host } = scene();
    const seenWhenWritten: { stopped: boolean; background: string }[] = [];
    new MutationObserver(() => {
      seenWhenWritten.push({
        stopped: document.querySelector(stopRule) !== null,
        background: fade().backgroundColor,
      });
    }).observe(host, { attributes: true, attributeFilter: ["data-osechi-color-scheme"] });
    expect(document.querySelector(stopRule)).toBeNull();
    change();
    expect(document.querySelector(stopRule)).not.toBeNull();
    await expect.poll(() => seenWhenWritten.length).toBeGreaterThan(0);
    expect(seenWhenWritten[0]).toEqual({ stopped: true, background: "rgb(0, 0, 0)" });
    await expect.poll(() => document.querySelector(stopRule)).toBeNull();
    expect(fade().transitionDuration).toBe("3s");
  },
);

test(
  "keepTransitions, given as a value or as a function, adds no style and the box fades",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    for (const keepTransitions of [true, () => true]) {
      const { change, fade } = scene({ keepTransitions });
      change();
      expect(document.querySelector(stopRule)).toBeNull();
      expect(fade().backgroundColor).not.toBe("rgb(0, 0, 0)");
      expect(fade().transitionDuration).toBe("3s");
    }
  },
);

test(
  "a function that gives false after it gave true is read at each change",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  () => {
    const [keeps, setKeeps] = createSignal(true);
    const { change } = scene({ keepTransitions: keeps });
    change();
    expect(document.querySelector(stopRule)).toBeNull();
    setKeeps(false);
    flush();
    change();
    expect(document.querySelector(stopRule)).not.toBeNull();
  },
);

test(
  "a second change inside the window keeps one style, and the window ends once after the last",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const { change } = scene();
    change();
    change();
    expect(document.querySelectorAll(stopRule)).toHaveLength(1);
    await expect.poll(() => document.querySelector(stopRule)).toBeNull();
  },
);

test.for([
  { name: "the component", again: 0 },
  { name: "another one that keeps transitions", again: 1 },
])(
  "a change by $name a frame later keeps transitions off for a whole window after it, and a change after that opens a new one",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async ({ again }) => {
    const controls: Controls[] = [];
    function Probe(props: { keeps: boolean }) {
      controls.push(createColorScheme({ keepTransitions: props.keeps }));
      return null;
    }
    mounted(() => (
      <OsechiProvider colorSchemeManager={inMemory()}>
        <Probe keeps={false} />
        <Probe keeps />
      </OsechiProvider>
    ));
    const change = (by: number, scheme: "light" | "dark") => {
      controls[by]?.setColorScheme(scheme);
      flush();
    };
    const nextFrame = () => new Promise(requestAnimationFrame);
    const isStopped = () => {
      flush();
      return document.querySelector(stopRule) !== null;
    };
    change(0, "dark");
    await nextFrame();
    change(again, "light");
    await nextFrame();
    expect(isStopped(), "a frame after the second change").toBe(true);
    await expect.poll(isStopped).toBe(false);
    change(0, "dark");
    expect(isStopped(), "a later change").toBe(true);
  },
);

test(
  "keepTransitions given as a function is read once for one change, not again when the scheme is written",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const reads = vi.fn(() => false);
    const { change, host } = scene({ keepTransitions: reads });
    change();
    await expect.poll(() => host.dataset.osechiColorScheme).toBe("dark");
    await expect.poll(() => document.querySelector(stopRule)).toBeNull();
    expect(reads).toHaveBeenCalledTimes(1);
  },
);

test(
  "a component that leaves while the window is open takes the style with it, and a later change through its controls adds none",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    let controls: Controls | undefined;
    const [shown, setShown] = createSignal(true);
    function Probe() {
      controls = createColorScheme();
      return null;
    }
    mounted(() => (
      <OsechiProvider colorSchemeManager={inMemory()}>{shown() ? <Probe /> : null}</OsechiProvider>
    ));
    controls?.setColorScheme("dark");
    flush();
    expect(document.querySelector(stopRule)).not.toBeNull();
    setShown(false);
    flush();
    expect(document.querySelector(stopRule)).toBeNull();
    controls?.setColorScheme("light");
    flush();
    expect(document.querySelector(stopRule)).toBeNull();
  },
);

test(
  "two components of one provider each hold the style, and it stays until both windows end",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const all: Controls[] = [];
    function Probe() {
      all.push(createColorScheme());
      return null;
    }
    mounted(() => (
      <OsechiProvider colorSchemeManager={inMemory()}>
        <Probe />
        <Probe />
      </OsechiProvider>
    ));
    all[0]?.setColorScheme("dark");
    all[1]?.setColorScheme("light");
    flush();
    expect(document.querySelectorAll(stopRule)).toHaveLength(1);
    await expect.poll(() => document.querySelector(stopRule)).toBeNull();
  },
);

test(
  "a provider inside another renders no second style, and the style carries the page's nonce",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  () => {
    let controls: Controls | undefined;
    function Probe() {
      controls = createColorScheme();
      return null;
    }
    mounted(() => (
      <OsechiProvider colorSchemeManager={inMemory()} getStyleNonce={() => "page-nonce"}>
        <OsechiProvider>
          <Probe />
        </OsechiProvider>
      </OsechiProvider>
    ));
    controls?.setColorScheme("dark");
    flush();
    const styles = document.querySelectorAll<HTMLStyleElement>(stopRule);
    expect(styles).toHaveLength(1);
    expect(styles[0]?.nonce).toBe("page-nonce");
  },
);

test(
  "a keepTransitions that reads a signal raises no Solid development diagnostic when the scheme changes",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const [keeps] = createSignal(false);
    const diagnostics: string[] = [];
    const record = (...given: unknown[]) => {
      diagnostics.push(given.map(String).join(" "));
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(record);
    const error = vi.spyOn(console, "error").mockImplementation(record);
    try {
      const { change } = scene({ keepTransitions: keeps });
      change();
      await expect.poll(() => document.querySelector(stopRule)).toBeNull();
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
    expect(diagnostics).toEqual([]);
  },
);

test(
  "the style stays through the first frame the browser draws after it writes the scheme, so the new colour is computed with transitions off",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  async () => {
    const { change, host } = scene();
    const seenInTheNextFrame: boolean[] = [];
    new MutationObserver(() => {
      requestAnimationFrame(() =>
        seenInTheNextFrame.push(document.querySelector(stopRule) !== null),
      );
    }).observe(host, { attributes: true, attributeFilter: ["data-osechi-color-scheme"] });
    change();
    await expect.poll(() => seenInTheNextFrame.length).toBeGreaterThan(0);
    expect(seenInTheNextFrame[0]).toBe(true);
    await expect.poll(() => document.querySelector(stopRule)).toBeNull();
  },
);

test(
  "a control that a forced scheme refuses adds no style",
  { tags: ["rule:colour-scheme-keep-transitions"] },
  () => {
    let controls: Controls | undefined;
    function Probe() {
      controls = createColorScheme();
      return null;
    }
    mounted(() => (
      <OsechiProvider colorSchemeManager={inMemory()} forceColorScheme="dark">
        <Probe />
      </OsechiProvider>
    ));
    const pressed = controls;
    if (pressed === undefined) throw new Error("the probe did not mount");
    for (const press of [
      () => pressed.setColorScheme("light"),
      () => pressed.toggleColorScheme(),
      () => pressed.clearColorScheme(),
    ]) {
      press();
      flush();
      expect(document.querySelector(stopRule)).toBeNull();
    }
  },
);
