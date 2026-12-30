import { DatesProvider, Month } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import {
  aboveMonthSettings,
  monthNames,
  monthSectionId,
  monthSettings,
  monthShown,
} from "#/src/sections/month-setups.ts";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

type Setting = { readonly name: string; readonly given: object };

export function MonthSection() {
  const [selected, setSelected] = createSignal<string>();
  const [chosen, setChosen] = createSignal<readonly string[]>([]);
  const givenBy = (settings: readonly Setting[]) =>
    Object.assign(
      {},
      ...settings.filter(({ name }) => chosen().includes(name)).map(({ given }) => given),
    );
  const groups = [
    { label: monthNames.provider, settings: aboveMonthSettings },
    { label: monthNames.month, settings: monthSettings },
  ];

  return (
    <section id={monthSectionId} aria-label="Month">
      <h2>Month</h2>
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
      <DatesProvider settings={givenBy(aboveMonthSettings)}>
        <div style={{ width: "560px" }}>
          <Month
            ref={refOf("Month")}
            month={monthShown}
            highlightToday
            getDayProps={(date) => ({
              selected: date === selected(),
              onClick: () => setSelected(date),
            })}
            {...givenBy(monthSettings)}
          />
        </div>
      </DatesProvider>
    </section>
  );
}

placeOnPage(MonthSection, 137);
