import { createFloatingWindow } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";

export function FloatingWindowExample() {
  const [opened, setOpened] = createSignal(false);
  const [constrained, setConstrained] = createSignal(true);
  const [place, setPlace] = createSignal("no place yet");
  const { ref, style, setPosition, isDragging } = createFloatingWindow<HTMLDivElement>({
    initialPosition: { right: 40, bottom: 40 },
    constrainToViewport: constrained,
    constrainOffset: 16,
    dragHandleSelector: "[data-handle]",
    excludeDragHandleSelector: "button",
    onPositionChange: ({ x, y }) => setPlace(`${Math.round(x)}, ${Math.round(y)}`),
  });

  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={constrained()}
          onChange={(event) => setConstrained(event.currentTarget.checked)}
        />
        constrainToViewport
      </label>
      <button type="button" onClick={() => setOpened((shown) => !shown)}>
        Show or hide the notes
      </button>
      <p>
        The notes are at <output data-testid="press-drag-place">{place()}</output>
      </p>
      <Show when={opened()}>
        <div
          ref={ref}
          role="region"
          aria-label="Pinned notes"
          tabindex="0"
          style={{
            position: "fixed",
            width: "240px",
            "z-index": "10",
            border: "1px solid currentColor",
            background: "Canvas",
            color: "CanvasText",
            ...style(),
          }}
        >
          <div
            data-handle
            style={{
              padding: "8px",
              cursor: isDragging() ? "grabbing" : "grab",
              "border-bottom": "1px solid currentColor",
            }}
          >
            Notes{" "}
            <button type="button" onClick={() => setOpened(false)}>
              Close
            </button>
          </div>
          <p style={{ padding: "8px", margin: "0" }}>
            Drag the bar above, not this text. Or focus the notes and press an arrow key.
          </p>
          <button type="button" onClick={() => setPosition({ left: 16 })}>
            Move left
          </button>
          <button type="button" onClick={() => setPosition({ right: 16 })}>
            Move right
          </button>
        </div>
      </Show>
    </>
  );
}
