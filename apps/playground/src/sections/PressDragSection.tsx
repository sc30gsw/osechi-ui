import { createDrag, createLongPress, type DragState } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { FloatingWindowExample } from "#/src/hook-examples/FloatingWindowExample.tsx";
import { placeOnPage } from "#/src/section-order.ts";

const step = 16;

const arrows: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-step, 0],
  ArrowRight: [step, 0],
  ArrowUp: [0, -step],
  ArrowDown: [0, step],
};

function LongPressExample() {
  const [cancelsOnMove, setCancelsOnMove] = createSignal(false);
  const [menuOpened, setMenuOpened] = createSignal(false);
  const [said, setSaid] = createSignal("Nothing pressed yet");
  const file = createLongPress(
    () => {
      setMenuOpened(true);
      setSaid("Held: the options are open");
    },
    {
      cancelOnMove: cancelsOnMove,
      onStart: () => setSaid("Pressed: keep holding"),
      onCancel: () => setSaid("Cancelled before the threshold"),
      onFinish: () => setSaid("Released after a long press"),
    },
  );

  return (
    <div role="group" aria-label="createLongPress">
      <label>
        <input
          type="checkbox"
          checked={cancelsOnMove()}
          onChange={(event) => setCancelsOnMove(event.currentTarget.checked)}
        />
        cancelOnMove
      </label>
      <div class="region">
        <p ref={file} style={{ "user-select": "none", padding: "24px", margin: "0" }}>
          Hold report.pdf for its options
        </p>
        <button
          type="button"
          aria-expanded={menuOpened() ? "true" : "false"}
          onClick={() => setMenuOpened((opened) => !opened)}
        >
          Options of report.pdf
        </button>
        <Show when={menuOpened()}>
          <p data-testid="press-drag-options">Rename, duplicate, delete</p>
        </Show>
      </div>
      <p>
        Press: <output data-testid="press-drag-press">{said()}</output>
      </p>
    </div>
  );
}

function DragExample() {
  const [axis, setAxis] = createSignal<"x" | "lock" | undefined>(undefined);
  const [resting, setResting] = createSignal<readonly [x: number, y: number]>([0, 0]);
  const [moved, setMoved] = createSignal<readonly [x: number, y: number]>([0, 0]);
  const [taps, setTaps] = createSignal(0);
  const place = () => [resting()[0] + moved()[0], resting()[1] + moved()[1]] as const;
  const follow = ({ movement, last, tap, canceled }: DragState) => {
    if (tap) setTaps((count) => count + 1);
    if (!last) {
      setMoved(movement);
      return;
    }
    setMoved([0, 0]);
    if (!canceled) setResting(([x, y]) => [x + movement[0], y + movement[1]]);
  };
  const { ref, active } = createDrag<HTMLButtonElement>(follow, {
    axis,
    threshold: 4,
    filterTaps: true,
  });

  return (
    <div role="group" aria-label="createDrag">
      <label>
        axis{" "}
        <select
          onChange={(event) => {
            const { value } = event.currentTarget;
            setAxis(value === "x" || value === "lock" ? value : undefined);
          }}
        >
          <option>both</option>
          <option>x</option>
          <option>lock</option>
        </select>
      </label>
      <div class="region" style={{ height: "160px" }}>
        <button
          type="button"
          ref={ref}
          style={{
            "touch-action": "none",
            translate: `${place()[0]}px ${place()[1]}px`,
            outline: active() ? "3px solid currentColor" : undefined,
          }}
          onKeyDown={(event) => {
            const by = arrows[event.key];
            if (by === undefined) return;
            event.preventDefault();
            setResting(([x, y]) => [x + by[0], y + by[1]]);
          }}
        >
          Drag this card, or use the arrow keys
        </button>
      </div>
      <p>
        Moved by <output data-testid="press-drag-moved">{place().join(", ")}</output>, taps{" "}
        <output data-testid="press-drag-taps">{taps()}</output>
      </p>
    </div>
  );
}

export function PressDragSection() {
  return (
    <section id="press-drag" aria-labelledby="press-drag-heading">
      <h2 id="press-drag-heading">Press and drag</h2>
      <LongPressExample />
      <DragExample />
      <div role="group" aria-label="createFloatingWindow">
        <FloatingWindowExample />
      </div>
    </section>
  );
}

placeOnPage(PressDragSection, 410);
