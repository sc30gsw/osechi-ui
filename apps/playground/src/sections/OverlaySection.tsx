import { Overlay } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";

export function OverlaySection() {
  return (
    <section id="overlay" aria-label="Overlay">
      <h2>Overlay</h2>
      <div style={{ position: "relative", height: "6rem" }}>
        <Overlay ref={refOf("Overlay")} data-testid="overlay-default" />
      </div>
      <div style={{ position: "relative", height: "6rem" }}>
        <Overlay
          data-testid="overlay-centered"
          color="rgb(255, 0, 0)"
          backgroundOpacity={0.3}
          blur={2}
          radius="md"
          center
        >
          <span data-testid="overlay-content">Loading</span>
        </Overlay>
      </div>
    </section>
  );
}
