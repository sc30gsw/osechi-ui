import { Box, Button, FocusTrap, OptionalPortal, Portal } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";

export function PortalSection() {
  const [held, setHeld] = createSignal(false);
  return (
    <Box component="section" id="portal" aria-label="Portal">
      <h2>Portal</h2>
      <Portal>
        <p data-testid="portal-shared">Rendered in the shared node of the body</p>
      </Portal>
      <Portal reuseTargetNode={false} id="portal-own" class="portal-own" ref={refOf("Portal")}>
        <p data-testid="portal-own-content">Rendered in a node of its own</p>
      </Portal>
      <div id="portal-target" data-testid="portal-target" style={{ height: "2rem" }} />
      <Portal target="#portal-target">
        <p data-testid="portal-selected" style={{ margin: 0 }}>
          Rendered in the element the selector names
        </p>
      </Portal>
      <OptionalPortal withinPortal={false}>
        <p data-testid="portal-in-place">Rendered in place</p>
      </OptionalPortal>
      <Button aria-pressed={held() ? "true" : "false"} onClick={() => setHeld((on) => !on)}>
        Hold focus
      </Button>
      <FocusTrap active={held()}>
        <div role="group" aria-label="Focus trap">
          <Button>First in the trap</Button>
          <Button>Second in the trap</Button>
        </div>
      </FocusTrap>
    </Box>
  );
}
