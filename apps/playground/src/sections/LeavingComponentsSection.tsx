import { createDisclosure, createFocusWithin } from "@osechi/primitives";
import { createSignal, onCleanup, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

function NoteField(props: { onLeave: () => void; onRemove: () => void }) {
  const { ref } = createFocusWithin({ onBlur: () => props.onLeave() });

  return (
    <div ref={ref} class="region">
      <input aria-label="Note" />
      <button
        type="button"
        onClick={(event) => {
          props.onRemove();
          event.currentTarget.blur();
        }}
      >
        Remove the note
      </button>
    </div>
  );
}

function DetailsPanel(props: { onClose: () => void; onRemove: () => void }) {
  const [opened, { close, toggle }] = createDisclosure(true, { onClose: () => props.onClose() });
  onCleanup(close);

  return (
    <div class="region">
      <button type="button" aria-expanded={opened() ? "true" : "false"} onClick={toggle}>
        Details
      </button>
      <button type="button" onClick={() => props.onRemove()}>
        Remove the panel
      </button>
    </div>
  );
}

export function LeavingComponentsSection() {
  const [hasNote, setHasNote] = createSignal(true);
  const [leaves, setLeaves] = createSignal(0);
  const [hasPanel, setHasPanel] = createSignal(true);
  const [closes, setCloses] = createSignal(0);

  return (
    <section id="leaving-components" aria-labelledby="leaving-components-heading">
      <h2 id="leaving-components-heading">Components that leave the page</h2>
      <div role="group" aria-label="createFocusWithin">
        <Show when={hasNote()} fallback={<p>The note is gone</p>}>
          <NoteField
            onLeave={() => setLeaves((count) => count + 1)}
            onRemove={() => setHasNote(false)}
          />
        </Show>
        <p>
          onBlur calls: <output data-testid="leaving-components-blurs">{leaves()}</output>
        </p>
      </div>
      <div role="group" aria-label="createDisclosure">
        <Show when={hasPanel()} fallback={<p>The panel is gone</p>}>
          <DetailsPanel
            onClose={() => setCloses((count) => count + 1)}
            onRemove={() => setHasPanel(false)}
          />
        </Show>
        <p>
          onClose calls: <output data-testid="leaving-components-closes">{closes()}</output>
        </p>
      </div>
    </section>
  );
}

placeOnPage(LeavingComponentsSection, 410);
