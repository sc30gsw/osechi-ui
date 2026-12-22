import { createTheme, OsechiProvider } from "@osechi/core";
import { Day } from "@osechi/dates";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { dayDates, dayNames, daySectionId, dayTheme } from "#/src/sections/day-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const theme = createTheme({
  components: {
    Day: { defaultProps: { size: dayTheme.size }, classes: { root: dayTheme.rootClass } },
  },
});

export function DaySection() {
  const [chosen, setChosen] = createSignal(false);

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
      <OsechiProvider theme={theme} withCssVariables={false}>
        <Day date={dayDates.themed} />
      </OsechiProvider>
      <div dir="rtl" role="group" aria-label={dayNames.rightToLeft}>
        <Day date="2026-01-20" selected inRange firstInRange />
        <Day date="2026-01-21" inRange />
        <Day date="2026-01-22" selected inRange lastInRange />
      </div>
    </section>
  );
}

placeOnPage(DaySection, 135);
