import { MiniCalendar } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  miniCalendarDates,
  miniCalendarNames,
  miniCalendarSectionId,
  miniCalendarSettings,
} from "#/src/sections/mini-calendar-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function MiniCalendarSection() {
  const [chosen, setChosen] = createSignal<string>(miniCalendarDates.chosen);
  const [held, setHeld] = createSignal<string>(miniCalendarDates.first);
  const [turned, setTurned] = createSignal("not turned yet");
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...miniCalendarSettings
        .filter(({ name }) => given().includes(name))
        .map((setting) => setting.given),
    );

  return (
    <section id={miniCalendarSectionId} aria-label="MiniCalendar">
      <h2>MiniCalendar</h2>
      <MiniCalendar
        ref={refOf("MiniCalendar")}
        role="group"
        aria-label={miniCalendarNames.chosen}
        defaultDate={miniCalendarDates.first}
        value={chosen()}
        onChange={(date) => setChosen(date)}
      />
      <MiniCalendar
        role="group"
        aria-label={miniCalendarNames.limited}
        defaultDate={miniCalendarDates.first}
        minDate={miniCalendarDates.first}
        maxDate="2026-03-07"
        classes={{ days: "danger" }}
        mt="md"
      />
      <div dir="rtl" role="group" aria-label={miniCalendarNames.rightToLeft}>
        <MiniCalendar defaultDate={miniCalendarDates.first} locale="ar" />
      </div>
      <MiniCalendar role="group" aria-label={miniCalendarNames.today} />
      <MiniCalendar
        role="group"
        aria-label={miniCalendarNames.past}
        defaultDate={miniCalendarDates.first}
        value={new Date()}
        maxDate={new Date()}
      />
      <div role="group" aria-label={miniCalendarNames.held}>
        <MiniCalendar
          date={held()}
          onDateChange={(date) => setHeld(date)}
          onPrevious={() => setTurned("turned back")}
          onNext={() => setTurned("turned on")}
          numberOfDays={3}
        />
        <output>
          {held()}, {turned()}
        </output>
        <button type="button" onClick={() => setHeld(miniCalendarDates.first)}>
          Back to the first day
        </button>
      </div>
      <div role="group" aria-label={miniCalendarNames.settings}>
        <For each={miniCalendarSettings}>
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
        <MiniCalendar defaultDate={miniCalendarDates.first} {...settings()} />
      </div>
    </section>
  );
}

placeOnPage(MiniCalendarSection, 139);
