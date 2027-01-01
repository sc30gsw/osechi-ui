import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  numberIn,
  recordIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { AppShell, createAppShellResize } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;

beforeAll(async () => {
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
    document.head.append(stylesheet);
  });
});

afterAll(() => stylesheet.remove());

const graph = await modelGraph("formal/app-shell-resize/AppShellResize.tla.ts");
const where = "the app shell resize replay";
const pixels = 10;
const configured = 1;
const keys: Readonly<Record<string, string>> = {
  less: "ArrowLeft",
  more: "ArrowRight",
  home: "Home",
  end: "End",
};

function modelledShell(start: Vars) {
  const threshold = numberIn(start.threshold, where) * pixels;
  const initially = numberIn(start.initially, where) * pixels;
  const calls: string[] = [];
  const commands: { set?: (size: number) => void } = {};
  const host = document.body.appendChild(document.createElement("div"));
  const [isResizable, setIsResizable] = createSignal(true);
  const dispose = render(() => {
    const resize = createAppShellResize({
      navbar: () =>
        isResizable()
          ? {
              min: configured * pixels,
              max: 2 * pixels,
              collapseThreshold: threshold === 0 ? undefined : threshold,
            }
          : undefined,
      aside: {},
      initialSizes: initially === 0 ? undefined : { navbar: initially },
      onResize: ({ navbar = 0 }) => calls.push(`resize ${navbar / pixels}`),
      onResizeEnd: ({ navbar = 0 }) => calls.push(`end ${navbar / pixels}`),
      onCollapseChange: (section, collapsed) =>
        calls.push(`${section} ${collapsed ? "shut" : "open"}`),
    });
    commands.set = resize.navbar.setSize;
    const size = { width: configured * pixels, breakpoint: 1 };
    return (
      <AppShell
        withBorder={false}
        transitionDuration={0}
        navbar={size}
        aside={size}
        resize={resize}
      >
        <AppShell.Navbar />
        <AppShell.Aside />
      </AppShell>
    );
  }, host);
  flush();
  const handleOf = (section: string) => {
    const element = host.querySelector<HTMLElement>(
      `[role="separator"][data-section="${section}"]`,
    );
    if (element === null) throw new Error(`the ${section} has no handle.`);
    return element;
  };
  const navbar = () => handleOf("navbar");
  const aside = handleOf("aside");
  const pointer = (on: EventTarget, type: string, clientX = 0, pointerId = 1) =>
    on.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, pointerId }),
    );
  const shown = () => (navbar().parentElement?.getBoundingClientRect().width ?? 0) / pixels;
  const pressed = { at: 0 };
  const steps: Readonly<Record<string, (to: TlaValue) => unknown>> = {
    press: () => {
      pressed.at = shown();
      pointer(navbar(), "pointerdown");
    },
    dragTo: (to) => pointer(document, "pointermove", (numberIn(to, where) - pressed.at) * pixels),
    release: () => pointer(document, "pointerup"),
    cancel: () => pointer(document, "pointercancel"),
    drop: async () => {
      setIsResizable(false);
      flush();
      await Promise.resolve();
      setIsResizable(true);
    },
    asideIsDraggedMeanwhile: () => {
      pointer(aside, "pointerdown", 0, 2);
      pointer(document, "pointermove", -pixels, 2);
      pointer(document, "pointerup", -pixels, 2);
    },
    key: (key) =>
      navbar().dispatchEvent(
        new KeyboardEvent("keydown", {
          key: keys[stringIn(key, where)],
          bubbles: true,
          cancelable: true,
        }),
      ),
    set: (to) => commands.set?.(numberIn(to, where) * pixels),
    reset: () => navbar().dispatchEvent(new MouseEvent("dblclick", { bubbles: true })),
  };
  return {
    take: async ({ action, parameters: [given] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the shell takes no step ${action}.`);
      calls.length = 0;
      await step(given);
      flush();
      return { calls: [...calls], size: shown(), dragged: navbar().hasAttribute("data-active") };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

function callOf(name: string, told: TlaValue): string[] {
  if (told === "none") return [];
  return [`${name} ${typeof told === "number" ? told : stringIn(told, where)}`];
}

function sizeIn({ drag, held, initially }: Vars): TlaValue {
  const to = drag === undefined ? undefined : recordIn(drag, where).to;
  if (to !== undefined) return to;
  if (held === "configured") return configured;
  return held ?? (initially === 0 ? configured : initially);
}

for (const start of graph.initial) {
  const { threshold, initially } = start.vars;
  test(
    `every step the app shell resize model takes with the threshold ${numberIn(threshold, where)} and the first size ${numberIn(initially, where)} calls and shows what the model says`,
    { tags: ["rule:restated-model-app-shell-resize-tied"] },
    async () => {
      using shell = modelledShell(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        taken.push(edge.label);
        expect(await shell.take(edge), taken.slice(-10).join(", ")).toEqual({
          calls: [
            ...callOf("resize", after.resized),
            ...callOf("navbar", after.collapse),
            ...callOf("end", after.ended),
          ],
          size: sizeIn(after),
          dragged: after.drag !== undefined,
        });
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}
