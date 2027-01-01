import type { DateStringValue, QuarterPickerProps } from "@osechi/dates";
import { DatePicker, MonthPicker, QuarterPicker, WeekPicker, YearPicker } from "@osechi/dates";
import { createSignal, createStore } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  datePickersSectionId,
  deselectSetting,
  lastQuarterName,
  pickedNames,
  pickerNames,
  pickersFrom,
  singleSetting,
  stayPresets,
} from "#/src/sections/date-pickers-setups.ts";

type Picker = keyof typeof pickedNames;

export function DatePickersSection() {
  const [picked, setPicked] = createStore<Record<Picker, string>>({
    day: "",
    days: "",
    stay: "",
    held: "",
    weeks: "",
    month: "",
    quarters: "",
    laterQuarter: "",
    monthOfAnyYear: "",
    year: "",
    own: "",
  });
  const [held, setHeld] = createSignal<DateStringValue | null>("2026-03-12");
  const [quarterLevel, setQuarterLevel] =
    createSignal<NonNullable<QuarterPickerProps["level"]>>("year");
  const [lastQuarter, setLastQuarter] = createSignal("");
  const [monthsLevel, setMonthsLevel] = createSignal<"year" | "decade">("decade");
  const [takesBack, setTakesBack] = createSignal(false);
  const [isOneDayEnough, setOneDayEnough] = createSignal(false);
  const tell = (picker: Picker) => (value: string | null | readonly (string | null)[]) =>
    setPicked((all) => {
      all[picker] = JSON.stringify(value);
    });
  const Told = (props: { of: Picker }) => (
    <output aria-label={pickedNames[props.of]}>{picked[props.of]}</output>
  );

  return (
    <section id={datePickersSectionId} aria-label="Date pickers">
      <h2>DatePicker, MonthPicker, QuarterPicker, WeekPicker and YearPicker</h2>
      <div role="group" aria-label={pickerNames.day}>
        <DatePicker
          ref={refOf("DatePicker")}
          {...pickersFrom}
          defaultValue="2026-03-10"
          onChange={tell("day")}
        />
        <Told of="day" />
      </div>
      <div role="group" aria-label={pickerNames.days}>
        <DatePicker {...pickersFrom} type="multiple" onChange={tell("days")} />
        <Told of="days" />
      </div>
      <div role="group" aria-label={pickerNames.stay}>
        <DatePicker
          {...pickersFrom}
          type="range"
          numberOfColumns={2}
          allowSingleDateInRange={isOneDayEnough()}
          excludeDate={(date) => date === "2026-03-20"}
          presets={stayPresets}
          onChange={tell("stay")}
        />
        <label>
          <input
            type="checkbox"
            checked={isOneDayEnough()}
            onChange={(event) => setOneDayEnough(event.currentTarget.checked)}
          />
          {singleSetting}
        </label>
        <Told of="stay" />
      </div>
      <div role="group" aria-label={pickerNames.held}>
        <DatePicker
          {...pickersFrom}
          type="default"
          allowDeselect={takesBack()}
          value={held()}
          onChange={(day) => {
            tell("held")(day);
            setHeld(day);
          }}
        />
        <label>
          <input
            type="checkbox"
            checked={takesBack()}
            onChange={(event) => setTakesBack(event.currentTarget.checked)}
          />
          {deselectSetting}
        </label>
        <Told of="held" />
      </div>
      <div role="group" aria-label={pickerNames.weeks}>
        <WeekPicker
          ref={refOf("WeekPicker")}
          {...pickersFrom}
          type="range"
          getWeekControlProps={(first) => ({ disabled: first === "2026-03-30" })}
          onChange={tell("weeks")}
        />
        <Told of="weeks" />
      </div>
      <div role="group" aria-label={pickerNames.month}>
        <MonthPicker
          ref={refOf("MonthPicker")}
          {...pickersFrom}
          type="range"
          defaultLevel="year"
          onChange={tell("month")}
        />
        <Told of="month" />
      </div>
      <div role="group" aria-label={pickerNames.quarters}>
        <QuarterPicker
          ref={refOf("QuarterPicker")}
          {...pickersFrom}
          type="multiple"
          level={quarterLevel()}
          onLevelChange={(level) => setQuarterLevel(level)}
          quartersListFormat="[Qtr] Q"
          getQuarterControlProps={(date) => ({ disabled: date === "2026-10-01" })}
          onQuarterSelect={(date) => setLastQuarter(`pressed ${date}`)}
          onQuarterMouseEnter={(_, date) => setLastQuarter(`pointed at ${date}`)}
          onPreviousYear={(date) => setLastQuarter(`a year back to ${date}`)}
          onNextYear={(date) => setLastQuarter(`a year on to ${date}`)}
          onChange={tell("quarters")}
        />
        <Told of="quarters" />
        <output aria-label={lastQuarterName}>{lastQuarter()}</output>
      </div>
      <div role="group" aria-label={pickerNames.laterQuarter}>
        <QuarterPicker
          {...pickersFrom}
          defaultLevel="decade"
          maxLevel="decade"
          onChange={tell("laterQuarter")}
        />
        <Told of="laterQuarter" />
      </div>
      <div role="group" aria-label={pickerNames.monthOfAnyYear}>
        <MonthPicker
          {...pickersFrom}
          level={monthsLevel()}
          maxLevel="decade"
          onLevelChange={(level) => setMonthsLevel(level)}
          onChange={(month) => {
            tell("monthOfAnyYear")(month);
            setMonthsLevel("decade");
          }}
        />
        <Told of="monthOfAnyYear" />
      </div>
      <div role="group" aria-label={pickerNames.year}>
        <YearPicker ref={refOf("YearPicker")} {...pickersFrom} onChange={tell("year")} />
        <Told of="year" />
      </div>
      <div role="group" aria-label={pickerNames.own}>
        <DatePicker {...pickersFrom} p="md" class="danger" onChange={tell("own")} />
        <Told of="own" />
      </div>
    </section>
  );
}

placeOnPage(DatePickersSection, 139.5);
