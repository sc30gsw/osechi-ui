import { Box, Button, FocusTrap, Group, OptionalPortal, Portal } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";

const toggles = [
  "Shared node",
  "Own node",
  "Selector target",
  "Move the paragraph",
  "Hold focus",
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
  const [on, setOn] = createSignal<ReadonlySet<Toggle>>(new Set<Toggle>(["Own node"]));
  const flip = (name: Toggle) =>
    setOn((current) => {
      const next = new Set(current);
      if (!next.delete(name)) next.add(name);
      return next;
    });
  const has = (name: Toggle) => on().has(name);
  return (
    <Box component="section" id="portal" aria-label="Portal">
      <h2>Portal</h2>
      <Group>
        <For each={toggles}>
          {(name) => (
            <Button aria-pressed={has(name) ? "true" : "false"} onClick={() => flip(name)}>
              {name}
            </Button>
          )}
        </For>
      </Group>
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
      <Show when={has("Shared node")}>
        <Portal>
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
      <p>Focus trap: Tab runs through the two buttons below.</p>
      <FocusTrap active={has("Hold focus")}>
        <div role="group" aria-label="Focus trap" style={box}>
          <Button>First in the trap</Button>
          <Button>Second in the trap</Button>
        </div>
      </FocusTrap>
      <Button>After the trap</Button>
    </Box>
  );
}
