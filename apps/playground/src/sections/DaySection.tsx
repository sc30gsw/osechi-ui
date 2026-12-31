import { createTheme, OsechiProvider } from "@osechi/core";
import { Day } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  dayDates,
  dayNames,
  daySectionId,
  daySettings,
  dayTheme,
} from "#/src/sections/day-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const theme = createTheme({
  components: {
    Day: { defaultProps: { size: dayTheme.size }, classes: { root: dayTheme.rootClass } },
  },
});

export function DaySection() {
  const [chosen, setChosen] = createSignal(false);
  const [tried, setTried] = createSignal<string>(dayDates.tried);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...daySettings.filter(({ name }) => given().includes(name)).map((setting) => setting.given),
    );

  return (
    <section id={daySectionId} aria-label="Day">
      <h2>Day</h2>
      <Day
        ref={refOf("Day")}
        date={dayDates.chosen}
        selected={chosen()}
        onClick={() => setChosen((selected) => !selected)}
      />
      <Day date={dayDates.shown} highlightToday static />
      <Day date={dayDates.own} class="danger" p="md" />
      <Day
        date={dayDates.marked}
        renderDay={(date) => <strong title={date}>{dayNames.marked}</strong>}
      />
      <OsechiProvider theme={theme} withCssVariables={false}>
        <Day date={dayDates.themed} />
      </OsechiProvider>
      <div dir="rtl" role="group" aria-label={dayNames.rightToLeft}>
        <Day date="2026-01-20" selected inRange firstInRange />
        <Day date="2026-01-21" inRange />
        <Day date="2026-01-22" selected inRange lastInRange />
      </div>
      <div role="group" aria-label={dayNames.settings}>
        <For each={daySettings}>
          {({ name }) => (
            <label>
              <input
                type="checkbox"
                checked={given().includes(name)}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  setGiven((names) =>
                    checked ? [...names, name] : names.filter((other) => other !== name),
                  );
                }}
              />
              {name}
            </label>
          )}
        </For>
        <button type="button" onClick={() => setTried(Temporal.Now.plainDateISO().toString())}>
          {dayNames.today}
        </button>
        <div style={{ width: "8rem" }}>
          <Day date={tried()} {...settings()} />
        </div>
      </div>
    </section>
  );
}

placeOnPage(DaySection, 135);
