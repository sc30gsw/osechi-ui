import { TimeValue } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  timeValueAtFirst,
  timeValueNames,
  timeValueSectionId,
  timeValueSettings,
} from "#/src/sections/time-value-setups.ts";

export function TimeValueSection() {
  const [shown, setShown] = createSignal("");
  const given = () => timeValueSettings.find(({ name }) => name === shown())?.given;
  return (
    <section id={timeValueSectionId} aria-label="TimeValue">
      <h2>TimeValue</h2>
      <p role="status" aria-label={timeValueNames.written}>
        <TimeValue value={timeValueAtFirst.value} {...given()} />
      </p>
      <div role="group" aria-label={timeValueNames.settings}>
        <For each={timeValueSettings}>
          {({ name }) => (
            <label>
              <input
                type="checkbox"
                checked={shown() === name}
                onChange={(event) => setShown(event.currentTarget.checked ? name : "")}
              />
              {name}
            </label>
          )}
        </For>
      </div>
    </section>
  );
}

placeOnPage(TimeValueSection, 136);
