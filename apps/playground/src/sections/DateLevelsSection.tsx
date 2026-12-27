import { DatesProvider, DecadeLevel, MonthLevel, QuarterLevel, YearLevel } from "@osechi/dates";
import { createSignal, For, Match, Switch } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dateLevelNames,
  dateLevelSettings,
  dateLevelsSectionId,
  firstDate,
  longLabels,
} from "#/src/sections/date-levels-setups.ts";

export function DateLevelsSection() {
  const [level, setLevel] = createSignal<"month" | "year" | "decade">("month");
  const [date, setDate] = createSignal(firstDate);
  const [chosen, setChosen] = createSignal(firstDate);
  const [locale, setLocale] = createSignal("en");
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const [isLong, setIsLong] = createSignal(false);
  const turnBy = (months: number) => () =>
    setDate((shown) => Temporal.PlainDate.from(shown).add({ months }).toString());
  const goTo = (next: "month" | "year") => (start: string) => ({
    onClick: () => {
      setDate(start);
      setLevel(next);
    },
  });
  const settings = () =>
    Object.assign(
      {},
      ...dateLevelSettings.filter(({ name }) => given().includes(name)).map((each) => each.given),
    );

  return (
    <section id={dateLevelsSectionId} aria-label="MonthLevel, YearLevel and DecadeLevel">
      <h2>MonthLevel, YearLevel and DecadeLevel</h2>
      <DatesProvider settings={{ locale: locale() }}>
        <div role="group" aria-label={dateLevelNames.browsed} style={{ "min-height": "16rem" }}>
          <Switch>
            <Match when={level() === "month"}>
              <MonthLevel
                ref={refOf("MonthLevel")}
                month={date()}
                onPrevious={turnBy(-1)}
                onNext={turnBy(1)}
                onLevelClick={() => setLevel("year")}
                getDayProps={(day) => ({
                  selected: day === chosen(),
                  onClick: () => setChosen(day),
                })}
              />
            </Match>
            <Match when={level() === "year"}>
              <YearLevel
                ref={refOf("YearLevel")}
                year={date()}
                onPrevious={turnBy(-12)}
                onNext={turnBy(12)}
                onLevelClick={() => setLevel("decade")}
                getMonthControlProps={goTo("month")}
              />
            </Match>
            <Match when={level() === "decade"}>
              <DecadeLevel
                ref={refOf("DecadeLevel")}
                decade={date()}
                onPrevious={turnBy(-120)}
                onNext={turnBy(120)}
                getYearControlProps={goTo("year")}
              />
            </Match>
          </Switch>
          <output aria-label={dateLevelNames.chosen}>{chosen()}</output>
        </div>
      </DatesProvider>
      <label>
        <input
          type="checkbox"
          checked={locale() === "ja"}
          onChange={(event) => setLocale(event.currentTarget.checked ? "ja" : "en")}
        />
        {dateLevelNames.japanese}
      </label>
      <QuarterLevel
        ref={refOf("QuarterLevel")}
        role="group"
        aria-label={dateLevelNames.quarters}
        year={firstDate}
      />
      <YearLevel
        role="group"
        aria-label={dateLevelNames.own}
        year={firstDate}
        p="md"
        classes={{ calendarHeaderLevel: "danger" }}
      />
      <div role="group" aria-label={dateLevelNames.settings} style={{ width: "30rem" }}>
        <For each={dateLevelSettings}>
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
            checked={isLong()}
            onChange={(event) => setIsLong(event.currentTarget.checked)}
          />
          {dateLevelNames.longLabels}
        </label>
        <MonthLevel
          month={firstDate}
          monthLabelFormat={isLong() ? longLabels.month.label : undefined}
          {...settings()}
        />
        <YearLevel
          year={firstDate}
          yearLabelFormat={isLong() ? longLabels.year.label : undefined}
          monthsListFormat={isLong() ? longLabels.year.list : undefined}
          {...settings()}
        />
        <QuarterLevel
          year={firstDate}
          yearLabelFormat={isLong() ? longLabels.quarter.label : undefined}
          quartersListFormat={isLong() ? longLabels.quarter.list : undefined}
          {...settings()}
        />
        <DecadeLevel
          decade={firstDate}
          decadeLabelFormat={isLong() ? longLabels.decade.label : undefined}
          yearsListFormat={isLong() ? longLabels.decade.list : undefined}
          {...settings()}
        />
      </div>
    </section>
  );
}

placeOnPage(DateLevelsSection, 139);
