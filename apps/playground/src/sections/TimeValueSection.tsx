import { TimeValue, type TimeValueProps } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  timeValueAtFirst,
  timeValueNames,
  timeValueSectionId,
  timeValueSettings,
} from "#/src/sections/time-value-setups.ts";

export function TimeValueSection() {
  const [given, setGiven] = createSignal<Partial<TimeValueProps>>({});
  return (
    <section id={timeValueSectionId} aria-label="TimeValue">
      <h2>TimeValue</h2>
      <p role="status" aria-label={timeValueNames.written}>
        <TimeValue value={timeValueAtFirst.value} {...given()} />
      </p>
      <div role="group" aria-label={timeValueNames.settings}>
        <For each={timeValueSettings}>
          {(setting) => (
            <label>
              <input
                type="checkbox"
                checked={given() === setting.given}
                onChange={(event) => setGiven(event.currentTarget.checked ? setting.given : {})}
              />
              {setting.name}
            </label>
          )}
        </For>
      </div>
    </section>
  );
}

placeOnPage(TimeValueSection, 136);
