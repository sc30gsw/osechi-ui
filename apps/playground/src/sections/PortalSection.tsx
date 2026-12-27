import { Box, Button, FocusTrap, OptionalPortal, Portal } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createEffect, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { placeOnPage } from "#/src/section-order.ts";

const toggles = [
  "Shared node",
  "Own node",
  "Selector target",
  "Frame target",
  "Move the paragraph",
  "Hold focus",
  "Start on a hidden element",
] as const;

type Toggle = (typeof toggles)[number];

const badge = (corner: "left" | "right"): JSX.CSSProperties => ({
  position: "fixed",
  bottom: "1rem",
  [corner]: "1rem",
  margin: 0,
  padding: "0.5rem 0.75rem",
  background: "#fff",
  color: "#111",
  border: "3px solid #e0584f",
});

const box: JSX.CSSProperties = {
  "min-height": "4rem",
  padding: "0.5rem",
  border: "2px dashed #4a90e2",
};

export function PortalSection() {
  const { has, flip } = createToggles<Toggle>(["Own node"]);
  createEffect(
    () => has("Hold focus"),
    (holding) => {
      if (!holding) return;
      const letGo = (event: KeyboardEvent) => {
        if (event.key === "Escape") flip("Hold focus");
      };
      document.addEventListener("keydown", letGo);
      return () => document.removeEventListener("keydown", letGo);
    },
  );
  let frame: HTMLIFrameElement | undefined;
  return (
    <Box component="section" id="portal" aria-label="Portal">
      <h2>Portal</h2>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <p>Source box: the paragraph starts here.</p>
      <div data-testid="portal-source" style={box}>
        <OptionalPortal withinPortal={has("Move the paragraph")} target="#portal-target">
          <p data-testid="portal-moving" style={{ margin: 0 }}>
            The moving paragraph
          </p>
        </OptionalPortal>
      </div>
      <p>Target box: a Portal or the moving paragraph lands here.</p>
      <div id="portal-target" data-testid="portal-target" style={box}>
        <Show when={has("Selector target")}>
          <Portal target="#portal-target">
            <p data-testid="portal-selected" style={{ margin: 0 }}>
              Portal with a selector target
            </p>
          </Portal>
        </Show>
      </div>
      <p>Frame box: a Portal lands in the document of the frame.</p>
      <iframe
        ref={(element) => (frame = element)}
        title="Frame box"
        data-testid="portal-frame"
        style={{ ...box, height: "4rem" }}
      />
      <Show when={has("Frame target")}>
        <Portal target={frame?.contentDocument?.body}>
          <p data-testid="portal-framed">Portal in the document of a frame</p>
        </Portal>
      </Show>
      <Show when={has("Shared node")}>
        <Portal id="portal-left-out" class="portal-left-out">
          <p data-testid="portal-shared" style={badge("left")}>
            Portal in the shared node of the body
          </p>
        </Portal>
      </Show>
      <Show when={has("Own node")}>
        <Portal reuseTargetNode={false} id="portal-own" class="portal-own" ref={refOf("Portal")}>
          <p data-testid="portal-own-content" style={badge("right")}>
            Portal in a node of its own
          </p>
        </Portal>
      </Show>
      <p>
        Focus trap: Tab runs through the two buttons below, a click outside takes focus out, and
        Escape lets go. With Start on a hidden element, focus first goes to text only a screen
        reader reads.
      </p>
      <FocusTrap active={has("Hold focus")}>
        <div role="group" aria-label="Focus trap" style={box}>
          <Show when={has("Start on a hidden element")}>
            <FocusTrap.InitialFocus>Two buttons</FocusTrap.InitialFocus>
          </Show>
          <Button>First in the trap</Button>
          <Button>Second in the trap</Button>
        </div>
      </FocusTrap>
      <Button>After the trap</Button>
    </Box>
  );
}

placeOnPage(PortalSection, 100);
