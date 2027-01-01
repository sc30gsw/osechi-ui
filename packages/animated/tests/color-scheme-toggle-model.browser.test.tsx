import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  modelGraph,
  takeEveryStepFromAStart,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { buttonName, mounted } from "#/tests/support/toggle.tsx";

const { ColorSchemeToggle } = await import("#/dist/ColorSchemeToggle.jsx");

const graph = await modelGraph("formal/color-scheme-toggle/ColorSchemeToggle.tla.ts");

function browserMovedByHand() {
  const waiting: { update: () => void; end: () => void; begin: () => void }[] = [];
  let growing: (() => void) | undefined;
  const skip = () => {
    growing?.();
    growing = undefined;
  };
  vi.spyOn(document, "startViewTransition").mockImplementation((update) => {
    skip();
    const ready = Promise.withResolvers<undefined>();
    const finished = Promise.withResolvers<undefined>();
    waiting.push({
      update: () => {
        if (typeof update === "function") update();
      },
      begin: () => ready.resolve(undefined),
      end: () => finished.resolve(undefined),
    });
    return { ready: ready.promise, finished: finished.promise } as unknown as ViewTransition;
  });
  return {
    isCovered: () => growing !== undefined,
    capture: () => {
      const next = waiting.shift();
      if (next === undefined) throw new Error("no change waits for the browser.");
      next.update();
      if (waiting.length > 0) {
        next.end();
        return;
      }
      growing = next.end;
      next.begin();
    },
    end: skip,
  };
}

function clickAtTheMiddleOf(button: HTMLElement, target: Element) {
  const { left, top, width, height } = button.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      clientX: left + width / 2,
      clientY: top + height / 2,
    }),
  );
}

function modelledToggle() {
  const browser = browserMovedByHand();
  const [animated, setAnimated] = createSignal(true);
  const toggle = mounted(() => <ColorSchemeToggle aria-label={buttonName} animated={animated()} />);
  const pressed = (how: string, press: () => void) => {
    setAnimated(how === "true");
    flush();
    press();
  };
  const steps: Readonly<Record<string, (how: string) => void>> = {
    key: (how) => pressed(how, () => toggle.button.click()),
    pointer: (how) =>
      pressed(how, () =>
        clickAtTheMiddleOf(
          toggle.button,
          browser.isCovered() ? document.documentElement : toggle.button,
        ),
      ),
    capture: browser.capture,
    end: browser.end,
  };
  return {
    act: async ({ action, label, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      step(parameters.map(String).join());
      for (let round = 0; round < 6; round += 1) await Promise.resolve();
      flush();
    },
    shown: () => ({
      dark: toggle.scheme() === "dark",
      pressed: toggle.button.getAttribute("aria-pressed") === "true",
      covered: browser.isCovered(),
    }),
    leave: toggle.leave,
  };
}

test(
  "the toggle takes every step of the model's state graph, and shows the scheme the model says",
  { tags: ["rule:restated-model-color-scheme-toggle-tied"] },
  async () => {
    const wrong: string[] = [];
    const queue: (() => Promise<void>)[] = [];
    const taken = await takeEveryStepFromAStart(graph, async ({ steps, edge }) => {
      queue.push(async () => {
        const toggle = modelledToggle();
        for (const step of steps) await toggle.act(step);
        const { dark, covered } = varsOf(graph, edge.to);
        const shown = JSON.stringify(toggle.shown());
        if (shown !== JSON.stringify({ dark, pressed: dark, covered })) {
          wrong.push(`${steps.map(({ label }) => label).join(" ")}: ${shown}`);
        }
        toggle.leave();
      });
    });
    for (const run of queue) await run();
    expect(taken).toBeGreaterThan(graph.states.size);
    expect(wrong).toEqual([]);
  },
);
