import {
  DecadeLevelGroup,
  LevelsGroup,
  MonthLevel,
  MonthLevelGroup,
  QuarterLevelGroup,
  YearLevelGroup,
} from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  firstDate,
  levelGroupNames,
  levelGroupSettings,
  levelGroupsSectionId,
} from "#/src/sections/level-groups-setups.ts";

export function LevelGroupsSection() {
  const [month, setMonth] = createSignal(firstDate);
  const [chosen, setChosen] = createSignal(firstDate);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const turnBy = (months: number) => () =>
    setMonth((shown) => Temporal.PlainDate.from(shown).add({ months }).toString());
  const settings = () =>
    Object.assign(
      {},
      ...levelGroupSettings.filter(({ name }) => given().includes(name)).map((each) => each.given),
    );

  return (
    <section id={levelGroupsSectionId} aria-label="Groups of levels">
      <h2>Groups of levels</h2>
      <div role="group" aria-label={levelGroupNames.months}>
        <MonthLevelGroup
          ref={refOf("MonthLevelGroup")}
          month={month()}
          numberOfColumns={2}
          onPrevious={turnBy(-1)}
          onNext={turnBy(1)}
          levelControlAriaLabel={(page) =>
            `${Temporal.PlainDate.from(page).toLocaleString("en", { month: "long", year: "numeric" })}, the month shown`
          }
          getDayProps={(day) => ({
            selected: day === chosen(),
            onClick: () => setChosen(day),
          })}
        />
        <output aria-label={levelGroupNames.chosen}>{chosen()}</output>
      </div>
      <div role="group" aria-label={levelGroupNames.declines}>
        <MonthLevelGroup month={firstDate} numberOfColumns={2} />
      </div>
      <LevelsGroup
        ref={refOf("LevelsGroup")}
        role="group"
        aria-label={levelGroupNames.own}
        p="md"
        classes={{ root: "danger" }}
      >
        <MonthLevel month={firstDate} withNext={false} />
        <MonthLevel month="2026-04-14" withPrevious={false} />
      </LevelsGroup>
      <div role="group" aria-label={levelGroupNames.others} style={{ width: "60rem" }}>
        <For each={levelGroupSettings}>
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
        <MonthLevelGroup month={firstDate} numberOfColumns={2} {...settings()} />
        <YearLevelGroup
          ref={refOf("YearLevelGroup")}
          year={firstDate}
          numberOfColumns={2}
          {...settings()}
        />
        <QuarterLevelGroup
          ref={refOf("QuarterLevelGroup")}
          year={firstDate}
          numberOfColumns={2}
          {...settings()}
        />
        <DecadeLevelGroup
          ref={refOf("DecadeLevelGroup")}
          decade={firstDate}
          numberOfColumns={2}
          {...settings()}
        />
      </div>
    </section>
  );
}

placeOnPage(LevelGroupsSection, 139);
