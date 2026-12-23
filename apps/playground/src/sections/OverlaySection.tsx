import { Overlay } from "@osechi/core";
import { Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { placeOnPage } from "#/src/section-order.ts";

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
  "Half as wide, with padding",
  "A green overlay inside",
] as const;

type Toggle = (typeof toggles)[number];

export function OverlaySection() {
  const { has, flip } = createToggles<Toggle>(["Overlay"]);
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
            w={has("Half as wide, with padding") ? "50%" : undefined}
            p={has("Half as wide, with padding") ? "lg" : undefined}
          >
            <Show when={has("A green overlay inside")}>
              <Overlay data-testid="overlay-inner" color="rgb(0, 128, 0)" w="50%" />
            </Show>
            <span
              data-testid="overlay-content"
              style={{ color: "white", background: "black", padding: "0.25rem" }}
            >
              Overlay content
            </span>
          </Overlay>
        </Show>
      </div>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(OverlaySection, 50);
