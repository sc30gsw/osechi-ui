import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { FloatingWindow } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/floating-window-resize/FloatingWindowResize.tla.ts");
const where = "the resize replay";
const ownWidth = 120;
const pressedAt = 400;

beforeAll(linkLibraryStylesheets);

const dimensionsUnder = {
  wide: { initialWidth: ownWidth, minWidth: 110, maxWidth: 130 },
  narrow: { initialWidth: ownWidth, minWidth: 110, maxWidth: 120 },
  none: undefined,
};

type Limits = keyof typeof dimensionsUnder;

const limitsIn = (value: TlaValue) => stringIn(value, where) as Limits;

const widthIn = ({ limits, asked }: Vars) => {
  const { maxWidth = Infinity } = dimensionsUnder[limitsIn(limits)] ?? {};
  return Math.min(typeof asked === "number" ? asked : ownWidth, maxWidth);
};

function modelledWindow(start: Vars) {
  const calls: string[] = [];
  const [limits, setLimits] = createSignal<Limits>(limitsIn(start.limits));
  const [isOnThePage, setIsOnThePage] = createSignal(booleanIn(start.isOnThePage, where));
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <FloatingWindow
        withinPortal={false}
        constrainToViewport={false}
        initialPosition={{ top: 0, left: 0 }}
        dimensions={dimensionsUnder[limits()]}
        onResizeStart={() => calls.push("start")}
        onSizeChange={({ width }) => calls.push(`size ${width}`)}
        onResizeEnd={() => calls.push("end")}
      >
        <div style={{ width: `${ownWidth}px`, "max-width": "100%", height: "50px" }} />
        <Show when={isOnThePage()}>
          <FloatingWindow.ResizeHandle />
        </Show>
      </FloatingWindow>
    ),
    host,
  );
  flush();
  const root = host.firstElementChild;
  if (root === null) throw new Error("The window is not rendered.");
  const handle = () => {
    const found = root.querySelector('[role="separator"]');
    if (found === null) throw new Error("The handle is not rendered.");
    return found;
  };
  const point = (on: EventTarget, type: string, clientX: number) =>
    on.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, clientX }),
    );
  const steps: Readonly<Record<string, (given: TlaValue | undefined) => void>> = {
    press: () => point(handle(), "pointerdown", pressedAt),
    dragTo: (to) =>
      point(document, "pointermove", pressedAt + numberIn(to as TlaValue, where) - ownWidth),
    release: () => point(document, "pointerup", pressedAt),
    key: (key) =>
      handle().dispatchEvent(
        new KeyboardEvent("keydown", {
          key: stringIn(key as TlaValue, where),
          bubbles: true,
          cancelable: true,
        }),
      ),
    limit: (given) => setLimits(limitsIn(given as TlaValue)),
    leave: () => setIsOnThePage(false),
    comeBack: () => setIsOnThePage(true),
  };
  return {
    take: async ({ action, parameters: [given] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the window takes no step ${action}.`);
      calls.length = 0;
      step(given);
      flush();
      await Promise.resolve();
      return {
        calls: [...calls],
        resizing: root.querySelector("[data-resizing]") !== null,
        width: root.getBoundingClientRect().width,
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

for (const start of graph.initial) {
  test(
    "every step the resize model takes calls and shows what the model says",
    { tags: ["rule:restated-model-floating-window-resize-tied"] },
    async () => {
      using floatingWindow = modelledWindow(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        taken.push(edge.label);
        expect(await floatingWindow.take(edge), taken.slice(-10).join(", ")).toEqual({
          calls: [
            ...(after.hasStarted === true ? ["start"] : []),
            ...(typeof after.sized === "number" ? [`size ${after.sized}`] : []),
            ...(after.hasEnded === true ? ["end"] : []),
          ],
          resizing: after.grabbed !== "resting",
          width: widthIn(after),
        });
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}
