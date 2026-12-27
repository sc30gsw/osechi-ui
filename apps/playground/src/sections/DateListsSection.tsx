import { DatesProvider, MonthsList, QuartersList, YearsList } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dateListBounds,
  dateListNames,
  dateListSettings,
  type DateListSettings,
  dateListsSectionId,
  longLabels,
  shownPage,
} from "#/src/sections/date-lists-setups.ts";

const settingsOffered = [...dateListSettings, dateListBounds];

function createChoice() {
  const [chosen, setChosen] = createSignal("");
  return {
    chosen,
    controlProps: (date: string) => ({
      selected: date === chosen(),
      onClick: () => setChosen(date),
    }),
  };
}

export function DateListsSection() {
  const month = createChoice();
  const quarter = createChoice();
  const year = createChoice();
  const [page, setPage] = createSignal(shownPage);
  const [locale, setLocale] = createSignal("en");
  const [isLong, setIsLong] = createSignal(false);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    settingsOffered
      .filter(({ name }) => given().includes(name))
      .reduce<DateListSettings>((all, setting) => ({ ...all, ...setting.given }), {});

  return (
    <section id={dateListsSectionId} aria-label="MonthsList, QuartersList and YearsList">
      <h2>MonthsList, QuartersList and YearsList</h2>
      <div role="group" aria-label={dateListNames.settings}>
        <For each={settingsOffered}>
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
        <label>
          <input
            type="checkbox"
            checked={locale() === "ja"}
            onChange={(event) => setLocale(event.currentTarget.checked ? "ja" : "en")}
          />
          {dateListNames.japanese}
        </label>
        <label>
          <input
            type="checkbox"
            checked={isLong()}
            onChange={(event) => setIsLong(event.currentTarget.checked)}
          />
          {dateListNames.longLabels}
        </label>
        <button
          type="button"
          onClick={() =>
            setPage((date) => Temporal.PlainDate.from(date).add({ years: 10 }).toString())
          }
        >
          {dateListNames.later}
        </button>
      </div>
      <DatesProvider settings={{ locale: locale() }}>
        <div style={{ width: "30rem" }}>
          <MonthsList
            ref={refOf("MonthsList")}
            aria-label={dateListNames.MonthsList}
            year={page()}
            monthsListFormat={isLong() ? longLabels.MonthsList.format : undefined}
            getMonthControlProps={month.controlProps}
            {...settings()}
          />
          <output aria-label="Chosen month">{month.chosen()}</output>
          <QuartersList
            ref={refOf("QuartersList")}
            aria-label={dateListNames.QuartersList}
            year={page()}
            quartersListFormat={isLong() ? longLabels.QuartersList.format : undefined}
            getQuarterControlProps={quarter.controlProps}
            {...settings()}
          />
          <output aria-label="Chosen quarter">{quarter.chosen()}</output>
          <YearsList
            ref={refOf("YearsList")}
            aria-label={dateListNames.YearsList}
            decade={page()}
            yearsListFormat={isLong() ? longLabels.YearsList.format : undefined}
            getYearControlProps={year.controlProps}
            {...settings()}
          />
          <output aria-label="Chosen year">{year.chosen()}</output>
        </div>
      </DatesProvider>
      <QuartersList class="danger" mt="md" aria-label={dateListNames.own} year={shownPage} />
    </section>
  );
}

placeOnPage(DateListsSection, 137);
