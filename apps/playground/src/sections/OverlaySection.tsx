import { Button, Group, Overlay } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";

const stripes =
  "linear-gradient(90deg, #f5c542 0 25%, #3fae8c 25% 50%, #4a90e2 50% 75%, #e0584f 75%)";

const toggles = [
  "Overlay",
  "Red colour",
  "Dim to 0.9",
  "Blur the page behind",
  "Gradient",
  "Centre the content",
  "Rounded corners",
  "Fixed",
] as const;

type Toggle = (typeof toggles)[number];

export function OverlaySection() {
  const [on, setOn] = createSignal<ReadonlySet<Toggle>>(new Set<Toggle>(["Overlay"]));
  const flip = (name: Toggle) =>
    setOn((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const has = (name: Toggle) => on().has(name);
  return (
    <section id="overlay" aria-label="Overlay">
      <h2>Overlay</h2>
      <div
        data-testid="overlay-sample"
        style={{
          position: "relative",
          height: "12rem",
          background: stripes,
          contain: "paint",
        }}
      >
        <p style={{ margin: 0, padding: "0.5rem", "font-weight": 700 }}>
          The page under the overlay
        </p>
        <Show when={has("Overlay")}>
          <Overlay
            ref={refOf("Overlay")}
            data-testid="overlay-live"
            color={has("Red colour") ? "rgb(255, 0, 0)" : undefined}
            backgroundOpacity={has("Dim to 0.9") ? 0.9 : undefined}
            blur={has("Blur the page behind") ? 6 : undefined}
            gradient={has("Gradient") ? "linear-gradient(90deg, #000, #0000)" : undefined}
            center={has("Centre the content")}
            radius={has("Rounded corners") ? "md" : undefined}
            fixed={has("Fixed")}
          >
            <span
              data-testid="overlay-content"
              style={{ color: "white", background: "black", padding: "0.25rem" }}
            >
              Overlay content
            </span>
          </Overlay>
        </Show>
      </div>
      <Group>
        <For each={toggles}>
          {(name) => (
            <Button aria-pressed={has(name) ? "true" : "false"} onClick={() => flip(name)}>
              {name}
            </Button>
          )}
        </For>
      </Group>
    </section>
  );
}
