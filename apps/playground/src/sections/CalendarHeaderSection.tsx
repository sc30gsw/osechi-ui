import { CalendarHeader, getFormattedDate } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  calendarHeaderNames,
  calendarHeaderSectionId,
  calendarHeaderSettings,
} from "#/src/sections/calendar-header-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const labelOf = (month: number, format: string) =>
  getFormattedDate({
    type: "default",
    date: `2026-${String(month).padStart(2, "0")}-01`,
    locale: "en",
    format,
    labelSeparator: "",
  });

export function CalendarHeaderSection() {
  const [month, setMonth] = createSignal(2);
  const [level, setLevel] = createSignal<"month" | "year">("month");
  const isYear = () => level() === "year";
  const goTo = (next: "month" | "year") => () => setLevel(next);
  const [chosen, setChosen] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...calendarHeaderSettings
        .filter(({ name }) => chosen().includes(name))
        .map(({ given }) => given),
    );

  return (
    <section id={calendarHeaderSectionId} aria-label="CalendarHeader">
      <h2>CalendarHeader</h2>
      <CalendarHeader
        ref={refOf("CalendarHeader")}
        role="group"
        aria-label={calendarHeaderNames.turned}
        label={<b>{isYear() ? "2026" : labelOf(month(), "MMMM YYYY")}</b>}
        hasNextLevel={!isYear()}
        onLevelClick={level() === "month" ? goTo("year") : undefined}
        previousDisabled={isYear() || month() === 1}
        nextDisabled={isYear() || month() === 12}
        onPrevious={() => setMonth((shown) => shown - 1)}
        onNext={() => setMonth((shown) => shown + 1)}
      />
      <CalendarHeader
        role="group"
        aria-label={calendarHeaderNames.own}
        label="August 2026"
        p="md"
        classes={{ calendarHeaderLevel: "danger" }}
      />
      <div dir="rtl" role="group" aria-label={calendarHeaderNames.rightToLeft}>
        <CalendarHeader label="مارس 2026" previousLabel="السابق" nextLabel="التالي" />
      </div>
      <div role="group" aria-label={calendarHeaderNames.settings}>
        <For each={calendarHeaderSettings}>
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
        <CalendarHeader data-tried label="October 2026" {...settings()} />
      </div>
    </section>
  );
}

placeOnPage(CalendarHeaderSection, 138);
