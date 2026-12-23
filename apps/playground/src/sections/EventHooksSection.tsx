import { createActiveElement, createEventListener } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const framed = '<input aria-label="Field in the frame">';

function attachShadowField(host: HTMLDivElement) {
  const field = document.createElement("input");
  field.setAttribute("aria-label", "Field in the shadow root");
  host.attachShadow({ mode: "open" }).append(field);
}

export function EventHooksSection() {
  const [deep, setDeep] = createSignal(true);
  const [watchesRemoval, setWatchesRemoval] = createSignal(true);
  const [once, setOnce] = createSignal(false);
  const [hasFrame, setHasFrame] = createSignal(false);
  const [hasField, setHasField] = createSignal(true);
  const [hasShare, setHasShare] = createSignal(true);
  const [heard, setHeard] = createSignal<string[]>([]);
  const active = createActiveElement({ deep, triggerOnRemoval: watchesRemoval });
  const activeName = () => active()?.getAttribute("aria-label") ?? active()?.localName ?? "none";
  const clicked = createEventListener(
    "click",
    function () {
      const name = this?.textContent ?? "no this";
      setHeard((names) => [...names, name]);
    },
    () => ({ once: once() }),
  );

  return (
    <section id="event-hooks" aria-labelledby="event-hooks-heading">
      <h2 id="event-hooks-heading">Event hooks</h2>
      <div role="group" aria-label="createActiveElement">
        <label>
          <input
            type="checkbox"
            checked={deep()}
            onChange={(event) => setDeep(event.currentTarget.checked)}
          />
          deep
        </label>
        <label>
          <input
            type="checkbox"
            checked={watchesRemoval()}
            onChange={(event) => setWatchesRemoval(event.currentTarget.checked)}
          />
          triggerOnRemoval
        </label>
        <button type="button" onClick={() => setHasFrame(true)}>
          Add the frame
        </button>
        <div class="region">
          <Show when={hasFrame()}>
            <iframe title="Frame" srcdoc={framed} width="240" height="48" />
          </Show>
          <div ref={attachShadowField} aria-label="Shadow host" role="group" />
          <Show when={hasField()}>
            <input
              aria-label="Field that Enter removes"
              onKeyDown={(event) => {
                if (event.key === "Enter") setHasField(false);
              }}
            />
          </Show>
          <p>An empty place that takes no focus</p>
        </div>
        <p>
          Focused element: <output data-testid="event-hooks-active">{activeName()}</output>
        </p>
      </div>
      <div role="group" aria-label="createEventListener">
        <label>
          <input
            type="checkbox"
            checked={once()}
            onChange={(event) => setOnce(event.currentTarget.checked)}
          />
          once
        </label>
        <div class="region">
          <button type="button" ref={clicked}>
            Like
          </button>
          <Show when={hasShare()}>
            <button type="button" ref={clicked}>
              Share
            </button>
          </Show>
        </div>
        <button type="button" onClick={() => setHasShare((shown) => !shown)}>
          Show or remove Share
        </button>
        <p>
          Clicks heard:{" "}
          <output data-testid="event-hooks-heard">{heard().join(", ") || "none"}</output>
        </p>
      </div>
    </section>
  );
}

placeOnPage(EventHooksSection, 400);
