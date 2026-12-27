import { Calendar } from "@osechi/dates";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  calendarBounds,
  calendarNames,
  calendarSectionId,
  type HeldPage,
  heldFirst,
  modelledPages,
} from "#/src/sections/calendar-setups.ts";

export function CalendarSection() {
  const [chosen, setChosen] = createSignal("");
  const [held, setHeld] = createSignal<HeldPage>(heldFirst);
  const [asked, setAsked] = createSignal("nothing");
  const [shown, setShown] = createSignal<string>(modelledPages.defaultDate);
  const [isRefusing, setRefusing] = createSignal(false);
  const ask = (page: Partial<HeldPage>) => {
    setAsked(Object.values(page).join());
    if (!isRefusing()) setHeld((shown) => ({ ...shown, ...page }));
  };

  return (
    <section id={calendarSectionId} aria-label="Calendar">
      <h2>Calendar</h2>
      <div role="group" aria-label={calendarNames.own}>
        <Calendar
          ref={refOf("Calendar")}
          defaultDate={heldFirst.date}
          {...calendarBounds}
          p="md"
          class="danger"
          getDayProps={(day) => ({
            selected: day === chosen(),
            onClick: () => setChosen(day),
          })}
        />
      </div>
      <div role="group" aria-label={calendarNames.held}>
        <Calendar
          numberOfColumns={2}
          columnsToScroll={1}
          level={held().level}
          onLevelChange={(level) => ask({ level })}
          date={held().date}
          onDateChange={(date) => ask({ date })}
        />
        <output aria-label={calendarNames.asked}>{asked()}</output>
        <label>
          <input
            type="checkbox"
            checked={isRefusing()}
            onChange={(event) => setRefusing(event.currentTarget.checked)}
          />
          {calendarNames.refuses}
        </label>
      </div>
      <div role="group" aria-label={calendarNames.selects}>
        <Calendar defaultDate={heldFirst.date} withNativeLevelSelect {...calendarBounds} />
      </div>
      <div role="group" aria-label={calendarNames.today}>
        <Calendar withNativeLevelSelect />
      </div>
      <div role="group" aria-label={calendarNames.modelled}>
        <Calendar
          {...modelledPages}
          onDateChange={(next) => setShown(next)}
          getMonthControlProps={(date) => ({ "data-date": date })}
          getYearControlProps={(date) => ({ "data-date": date })}
        />
        <output aria-label={calendarNames.shown}>{shown()}</output>
      </div>
    </section>
  );
}

placeOnPage(CalendarSection, 139);
