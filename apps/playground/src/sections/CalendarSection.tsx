import { Calendar, createCalendar } from "@osechi/dates";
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
  outsideButtons,
  periodControls,
} from "#/src/sections/calendar-setups.ts";

function mondayOf(date: string) {
  const day = Temporal.PlainDate.from(date);
  return day.subtract({ days: day.dayOfWeek - 1 }).toString();
}

export function CalendarSection() {
  const [week, setWeek] = createSignal("");
  const [pointedWeek, setPointedWeek] = createSignal("");
  const [weekTold, setWeekTold] = createSignal("nothing");
  const [told, setTold] = createSignal("nothing");
  const [chosen, setChosen] = createSignal("");
  const [held, setHeld] = createSignal<HeldPage>(heldFirst);
  const [asked, setAsked] = createSignal("nothing");
  const [shown, setShown] = createSignal<string>(modelledPages.defaultDate);
  const [isRefusing, setRefusing] = createSignal(false);
  const outside = createCalendar({ defaultDate: heldFirst.date });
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
        <Calendar
          defaultDate={heldFirst.date}
          withNativeLevelSelect
          yearsSelectRange={[2020, 2028]}
          {...calendarBounds}
        />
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
      <div role="group" aria-label={calendarNames.week}>
        <Calendar
          defaultDate={heldFirst.date}
          enableKeyboardNavigation={false}
          monthLabelFormat="MMM YYYY"
          withCellSpacing={false}
          onPreviousMonth={(date) => setWeekTold(`back to ${date}`)}
          onNextMonth={(date) => setWeekTold(`on to ${date}`)}
          getDayProps={(day) => {
            const monday = mondayOf(day);
            const isPicked = monday === week();
            const isInWeek = isPicked || monday === pointedWeek();
            const { dayOfWeek } = Temporal.PlainDate.from(day);
            return {
              selected: isPicked,
              inRange: isInWeek,
              firstInRange: isInWeek && dayOfWeek === 1,
              lastInRange: isInWeek && dayOfWeek === 7,
              onMouseEnter: () => setPointedWeek(monday),
              onMouseLeave: () => setPointedWeek(""),
              onClick: () => {
                setWeek(monday);
                setWeekTold(`the week of ${monday}`);
              },
            };
          }}
        />
        <output aria-label={calendarNames.weekTold}>{weekTold()}</output>
      </div>
      <div role="group" aria-label={calendarNames.outside}>
        <button type="button" onClick={outside.previous}>
          {outsideButtons.previous}
        </button>
        <button type="button" onClick={outside.next}>
          {outsideButtons.next}
        </button>
        <button type="button" onClick={outside.nextYear}>
          {outsideButtons.nextYear}
        </button>
        <button type="button" onClick={() => outside.setLevel("decade")}>
          {outsideButtons.years}
        </button>
        <Calendar controller={outside} />
        <output aria-label={calendarNames.outsideShown}>
          {`${outside.getDisplayedLevel()} ${outside.getDisplayedDate()}`}
        </output>
      </div>
      <div role="group" aria-label={calendarNames.periods}>
        <Calendar
          defaultDate={heldFirst.date}
          defaultLevel="year"
          minLevel="year"
          maxLevel="decade"
          size="md"
          monthsListFormat="MMMM"
          yearsListFormat="[’]YY"
          yearLabelFormat="[Year] YYYY"
          decadeLabelFormat={(first, last) => `${first.slice(0, 4)} to ${last.slice(0, 4)}`}
          ariaLabels={periodControls}
          onMonthSelect={(date) => setTold(`the month of ${date}`)}
          onMonthMouseEnter={(_event, date) => setTold(`over the month of ${date}`)}
          onYearSelect={(date) => setTold(`the year of ${date}`)}
          onYearMouseEnter={(_event, date) => setTold(`over the year of ${date}`)}
          onPreviousYear={(date) => setTold(`a year back to ${date}`)}
          onNextYear={(date) => setTold(`a year on to ${date}`)}
          onPreviousDecade={(date) => setTold(`ten years back to ${date}`)}
          onNextDecade={(date) => setTold(`ten years on to ${date}`)}
        />
        <output aria-label={calendarNames.periodsTold}>{told()}</output>
      </div>
    </section>
  );
}

placeOnPage(CalendarSection, 139);
