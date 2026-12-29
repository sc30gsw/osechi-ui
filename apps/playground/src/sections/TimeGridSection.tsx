import { createTheme, OsechiProvider } from "@osechi/core";
import { getTimeRange, TimeGrid, TimeValue } from "@osechi/dates";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  timeGridNames,
  timeGridSectionId,
  timeGridSettings,
  timeGridTheme,
  timeGridTimes,
} from "#/src/sections/time-grid-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const theme = createTheme({
  components: {
    TimeGrid: {
      defaultProps: { radius: timeGridTheme.radius },
      classes: { root: timeGridTheme.rootClass },
    },
  },
});

const data = getTimeRange({
  startTime: timeGridTimes.start,
  endTime: timeGridTimes.end,
  interval: timeGridTimes.interval,
});

export function TimeGridSection() {
  const [kept, setKept] = createSignal<string | null>(timeGridTimes.kept);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...timeGridSettings
        .filter(({ name }) => given().includes(name))
        .map((setting) => setting.given),
    );

  return (
    <section id={timeGridSectionId} aria-label="TimeGrid">
      <h2>TimeGrid</h2>
      <div style={{ width: "24rem" }}>
        <TimeGrid ref={refOf("TimeGrid")} role="group" aria-label={timeGridNames.own} data={data} />
        <OsechiProvider theme={theme} withCssVariables={false}>
          <TimeGrid
            role="group"
            aria-label={timeGridNames.held}
            data={data}
            value={kept()}
            onChange={(time) => setKept(time)}
            allowDeselect
            mt="md"
          />
        </OsechiProvider>
        <p role="status" aria-label={timeGridNames.shown}>
          <Show when={kept()} fallback={timeGridNames.nothing}>
            {(time) => <TimeValue value={time()} format="12h" />}
          </Show>
        </p>
        <div role="group" aria-label={timeGridNames.settings}>
          <For each={timeGridSettings}>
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
          <TimeGrid data={data} defaultValue={timeGridTimes.atFirst} {...settings()} />
        </div>
      </div>
    </section>
  );
}

placeOnPage(TimeGridSection, 136);
