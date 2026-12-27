import { DatesProvider, WeekdaysRow } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import {
  providerSettings,
  rowSettings,
  weekdaysNames,
  weekdaysSectionId,
} from "#/src/sections/weekdays-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { refOf } from "#/src/ref-of.ts";

type Setting = { readonly name: string; readonly given: object };

export function WeekdaysSection() {
  const [chosen, setChosen] = createSignal<readonly string[]>([]);
  const givenBy = (settings: readonly Setting[]) =>
    Object.assign(
      {},
      ...settings.filter(({ name }) => chosen().includes(name)).map(({ given }) => given),
    );
  const groups = [
    { label: weekdaysNames.provider, settings: providerSettings },
    { label: weekdaysNames.row, settings: rowSettings },
  ];

  return (
    <section id={weekdaysSectionId} aria-label="Weekdays">
      <h2>Weekdays</h2>
      <For each={groups}>
        {({ label, settings }) => (
          <div role="group" aria-label={label}>
            <For each={settings}>
              {({ name }) => (
                <label>
                  <input
                    type="checkbox"
                    checked={chosen().includes(name)}
                    onChange={(event) => {
                      const { checked } = event.currentTarget;
                      setChosen((names) =>
                        checked ? [...names, name] : names.filter((other) => other !== name),
                      );
                    }}
                  />
                  {name}
                </label>
              )}
            </For>
          </div>
        )}
      </For>
      <DatesProvider settings={givenBy(providerSettings)}>
        <table>
          <thead>
            <WeekdaysRow ref={refOf("WeekdaysRow")} {...givenBy(rowSettings)} />
          </thead>
        </table>
      </DatesProvider>
    </section>
  );
}

placeOnPage(WeekdaysSection, 136);
