import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "date",
    "defaultDate",
    "onDateChange",
    "value",
    "onChange",
    "maxDate",
    "minDate",
    "numberOfDays",
    "monthLabelFormat",
    "getDayAriaLabel",
    "onNext",
    "onPrevious",
    "getDayProps",
    "size",
    "previousControlProps",
    "nextControlProps",
    "locale",
  ],
  parts: ["root", "control", "days", "day", "dayMonth", "dayNumber"],
  variables: ["--mini-calendar-font-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type MiniCalendarEntry = FunctionEntry<typeof reference>;

const { salmon } = testColours;

const namedByDate = { getDayAriaLabel: (date: string) => date } as const;

const calendar = (props: Partial<PropsOf<"MiniCalendar">> = {}) =>
  fixture("MiniCalendar", { date: "2025-01-01", numberOfDays: 3, ...namedByDate, ...props });

const ownCalendar = (props: PropsOf<"MiniCalendar"> = {}) =>
  fixture("MiniCalendar", { numberOfDays: 3, ...namedByDate, ...props });

const untypedCalendar = (props: Props) =>
  unbuilt("MiniCalendar", { date: "2025-01-01", numberOfDays: 3, ...props });

const dayPart = { part: "day" } as const;
const stillControls = { styles: { control: still.style, day: still.style } } as const;

type Shown = Pick<Rendered, "all">;

const buttonsIn = ({ all }: Shown, part: "control" | "day"): HTMLButtonElement[] =>
  all({ part }).filter((button) => button instanceof HTMLButtonElement);

const dateOf = (day: HTMLButtonElement) => day.ariaLabel;

const datesIn = (rendered: Shown) => buttonsIn(rendered, "day").map(dateOf);

const textsIn = ({ all }: Shown, part: "dayMonth" | "dayNumber") =>
  all({ part }).map(({ textContent }) => textContent);

const datesWhere = (rendered: Shown, holds: (day: HTMLButtonElement) => boolean) =>
  buttonsIn(rendered, "day").filter(holds).map(dateOf);

const disabledIn = (rendered: Shown) =>
  datesWhere(rendered, (day) => day.disabled && day.hasAttribute("data-disabled"));

const selectedIn = (rendered: Shown) =>
  datesWhere(rendered, (day) => day.hasAttribute("data-selected"));

function dayOf(rendered: Shown, date: string): HTMLButtonElement {
  const day = buttonsIn(rendered, "day").find((button) => dateOf(button) === date);
  if (day === undefined) throw new Error(`The calendar shows no ${date}.`);
  return day;
}

const turns = [
  {
    direction: "previous",
    name: "Previous",
    opposite: "next",
    beyond: "2024-12-29",
    props: { press: "onPrevious", given: "previousControlProps" },
    arrow: { ltr: 90, rtl: -90 },
  },
  {
    direction: "next",
    name: "Next",
    opposite: "previous",
    beyond: "2025-01-04",
    props: { press: "onNext", given: "nextControlProps" },
    arrow: { ltr: -90, rtl: 90 },
  },
] as const;

type Direction = (typeof turns)[number]["direction"];

function turnOf(rendered: Shown, direction: Direction): HTMLButtonElement {
  const control = buttonsIn(rendered, "control").find(
    ({ dataset }) => dataset.direction === direction,
  );
  if (control === undefined) throw new Error(`There is no ${direction} control.`);
  return control;
}

async function press(button: HTMLButtonElement): Promise<void> {
  button.click();
  await Promise.resolve();
}

function heardFrom(
  { update }: Pick<Rendered, "update">,
  handlers: readonly ("onDateChange" | "onChange" | "onPrevious" | "onNext")[],
): string[] {
  const heard: string[] = [];
  update(
    Object.fromEntries(
      handlers.map((handler) => [
        handler,
        (...given: readonly string[]) => heard.push([handler, ...given].join(" ")),
      ]),
    ),
  );
  return heard;
}

const angleOf = (arrow: Element) => {
  const { a, b } = new DOMMatrix(computed(arrow as HTMLElement, "transform"));
  return Math.round((Math.atan2(b, a) * 180) / Math.PI);
};

const dimmedLook = (button: HTMLElement) =>
  ["opacity", "cursor"].map((property) => computed(button, property));

const todayNow = () => Temporal.Now.plainDateISO().toString();

export const miniCalendarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "MiniCalendar",
      reference,
      fixture: untypedCalendar,
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("MiniCalendar", untypedCalendar),
    {
      id: "MiniCalendar.date.range",
      says: "the days shown run on from date, one button each, with its month over its number",
      about: "prop date",
      fixture: calendar({ date: "2025-01-30" }),
      assert: (rendered) => {
        expect(datesIn(rendered), "dates").toEqual(["2025-01-30", "2025-01-31", "2025-02-01"]);
        expect(textsIn(rendered, "dayMonth"), "months").toEqual(["Jan", "Jan", "Feb"]);
        expect(textsIn(rendered, "dayNumber"), "numbers").toEqual(["30", "31", "1"]);
        expect(
          [...buttonsIn(rendered, "day"), ...buttonsIn(rendered, "control")].map((button) =>
            button.getAttribute("type"),
          ),
          "types",
        ).toEqual(["button", "button", "button", "button", "button"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.day.name",
      says: "a day is named by the text it shows and its date, and by its date alone when its month is an element",
      about: "part day",
      fixture: fixture("MiniCalendar", {
        date: "2025-01-01",
        numberOfDays: 1,
        monthLabelFormat: "MMMM",
      }),
      assert: (rendered) => {
        const day = () => rendered.at(dayPart);
        expect(day().ariaLabel, "tokens").toBe("January 1, 1 January 2025");
        expect(day().textContent, "the text it shows").toBe("January 1");
        rendered.update({ monthLabelFormat: () => document.createElement("b") });
        expect(day().ariaLabel, "an element").toBe("1 January 2025");
        rendered.update({ locale: "de" });
        expect(day().ariaLabel, "German").toBe("1 Januar 2025");
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "MiniCalendar.get-day-aria-label.name",
      says: "getDayAriaLabel names each day, and a day it gives no text keeps its own name",
      about: "prop getDayAriaLabel",
      fixture: calendar({
        getDayAriaLabel: (date) => ({ "2025-01-01": `Pick ${date}`, "2025-01-02": "" })[date],
      }),
      assert: (rendered) => {
        expect(buttonsIn(rendered, "day").map((day) => day.ariaLabel)).toEqual([
          "Pick 2025-01-01",
          "Jan 2, 2 January 2025",
          "Jan 3, 3 January 2025",
        ]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.day.today",
      says: "the day the clock gives has aria-current=date, and no other day",
      about: "part day",
      fixture: calendar(),
      assert: (rendered) => {
        const current = () => datesWhere(rendered, (day) => day.ariaCurrent === "date");
        expect(current(), "other days").toEqual([]);
        rendered.update({ date: todayNow() });
        expect(current(), "from today").toEqual([todayNow()]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.date.controlled",
      says: "a turn of a calendar whose date is given calls onDateChange and leaves the days to the app",
      about: "prop date",
      fixture: calendar(),
      assert: async (rendered) => {
        const heard = heardFrom(rendered, ["onDateChange"]);
        await press(turnOf(rendered, "next"));
        expect(heard, "heard").toEqual(["onDateChange 2025-01-04"]);
        expect(datesIn(rendered)[0], "the first day").toBe("2025-01-01");
        rendered.update({ date: "2025-01-04" });
        expect(datesIn(rendered)[0], "once the app takes it").toBe("2025-01-04");
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.date.kept-button",
      says: "a day that stays shown when date changes keeps its button and its focus",
      about: "prop date",
      fixture: calendar(),
      assert: (rendered) => {
        const kept = dayOf(rendered, "2025-01-03");
        kept.focus();
        rendered.update({ date: "2025-01-03" });
        expect(datesIn(rendered)[0], "the first day").toBe("2025-01-03");
        expect(dayOf(rendered, "2025-01-03"), "its button").toBe(kept);
        expect(document.activeElement, "the focus").toBe(kept);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.date.unreadable",
      says: "a date that is no date reads Invalid Date on every day and calls no function that writes or names a day",
      about: "prop date",
      fixture: calendar({
        date: "no date",
        monthLabelFormat: () => "called",
        getDayAriaLabel: () => "called",
      }),
      assert: (rendered) => {
        const invalid = ["Invalid Date", "Invalid Date", "Invalid Date"];
        expect(datesIn(rendered), "names").toEqual(invalid);
        expect(textsIn(rendered, "dayMonth"), "months").toEqual(invalid);
      },
      status: "holds",
      decision: "Q550",
    },
    {
      id: "MiniCalendar.default-date.turn",
      says: "defaultDate is the first day shown, over value, and a turn then moves by the number of days shown, both ways",
      about: "prop defaultDate",
      fixture: ownCalendar({ defaultDate: "2025-01-01", value: "2025-03-10" }),
      assert: async (rendered) => {
        expect(datesIn(rendered)[0], "at first").toBe("2025-01-01");
        await press(turnOf(rendered, "next"));
        expect(datesIn(rendered), "after next").toEqual(["2025-01-04", "2025-01-05", "2025-01-06"]);
        await press(turnOf(rendered, "previous"));
        await press(turnOf(rendered, "previous"));
        expect(datesIn(rendered)[0], "after previous twice").toBe("2024-12-29");
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.default-date.fallback",
      says: "without date and defaultDate the first day is value, which moves nothing when it changes, and without value today",
      about: "prop defaultDate",
      fixture: ownCalendar({ value: "2025-03-10" }),
      assert: (rendered) => {
        expect(datesIn(rendered)[0], "value").toBe("2025-03-10");
        rendered.update({ value: "2025-06-20" });
        expect(datesIn(rendered)[0], "another value").toBe("2025-03-10");
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.default-date.today",
      says: "with no date at all the first day is today",
      about: "prop defaultDate",
      fixture: ownCalendar(),
      assert: (rendered) => {
        expect(datesIn(rendered)[0]).toBe(todayNow());
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.on-date-change.press",
      says: "a turn calls onDateChange with the new first day, and a press on a day does not",
      about: "prop onDateChange",
      fixture: ownCalendar({ defaultDate: "2025-01-01" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered, ["onDateChange"]);
        await press(turnOf(rendered, "next"));
        await press(turnOf(rendered, "next"));
        await press(dayOf(rendered, "2025-01-08"));
        await press(turnOf(rendered, "previous"));
        expect(heard).toEqual([
          "onDateChange 2025-01-04",
          "onDateChange 2025-01-07",
          "onDateChange 2025-01-04",
        ]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.value.selected",
      says: "the day that value names has data-selected, whatever its time, and null or a day not shown gives it to none",
      about: "prop value",
      fixture: calendar({ value: "2025-01-02 13:30:00" }),
      assert: (rendered) => {
        expect(selectedIn(rendered), "a day with a time").toEqual(["2025-01-02"]);
        rendered.update({ value: new Date(2025, 0, 3, 23, 59) });
        expect(selectedIn(rendered), "a Date").toEqual(["2025-01-03"]);
        for (const value of [null, undefined, "2025-02-02"]) {
          rendered.update({ value });
          expect(selectedIn(rendered), String(value)).toEqual([]);
        }
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.value.pressed",
      says: "aria-pressed is true on the selected day, and false on the others and once the limits exclude it",
      about: "prop value",
      fixture: calendar({ value: "2025-01-02" }),
      assert: (rendered) => {
        const pressed = () => buttonsIn(rendered, "day").map((day) => day.ariaPressed);
        expect(pressed()).toEqual(["false", "true", "false"]);
        rendered.update({ minDate: "2025-01-03" });
        expect(pressed(), "excluded").toEqual(["false", "false", "false"]);
        expect(selectedIn(rendered), "still marked").toEqual(["2025-01-02"]);
      },
      status: "holds",
      decision: "Q117",
    },
    {
      id: "MiniCalendar.on-change.press",
      says: "a press on a day calls onChange with it, the selected one too, and selects nothing on its own",
      about: "prop onChange",
      fixture: calendar({ value: "2025-01-02" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered, ["onChange", "onDateChange"]);
        await press(dayOf(rendered, "2025-01-03"));
        await press(dayOf(rendered, "2025-01-02"));
        expect(heard, "heard").toEqual(["onChange 2025-01-03", "onChange 2025-01-02"]);
        expect(selectedIn(rendered), "selected").toEqual(["2025-01-02"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.min-date.disables",
      says: "minDate disables the days before it and not its own, whatever its time",
      about: "prop minDate",
      fixture: calendar({ minDate: "2025-01-02 18:00:00" }),
      assert: async (rendered) => {
        const heard = heardFrom(rendered, ["onChange"]);
        expect(disabledIn(rendered), "2025-01-02").toEqual(["2025-01-01"]);
        await press(dayOf(rendered, "2025-01-01"));
        expect(heard, "a press on a disabled day").toEqual([]);
        rendered.update({ minDate: undefined });
        expect(disabledIn(rendered), "none").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.min-date.previous",
      says: "the previous control is disabled while the day before the first one shown is before minDate, and enabled while it is minDate's own",
      about: "prop minDate",
      fixture: calendar({ minDate: "2025-01-01" }),
      assert: (rendered) => {
        const states = () =>
          (["previous", "next"] as const).map((direction) => {
            const control = turnOf(rendered, direction);
            return [control.disabled, control.hasAttribute("data-disabled")];
          });
        expect(states(), "the first day").toEqual([
          [true, true],
          [false, false],
        ]);
        rendered.update({ minDate: "2024-12-31 18:00:00" });
        expect(states(), "the day before").toEqual([
          [false, false],
          [false, false],
        ]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.min-date.way-back",
      says: "with every day shown past a limit, the control that leads back to it is enabled and the other is disabled",
      about: "prop minDate",
      fixture: calendar({ maxDate: "2024-11-20" }),
      assert: (rendered) => {
        const states = () => turns.map(({ direction }) => turnOf(rendered, direction).disabled);
        expect(states(), "after maxDate").toEqual([false, true]);
        rendered.update({ maxDate: undefined, minDate: "2025-03-10" });
        expect(states(), "before minDate").toEqual([true, false]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.max-date.disables",
      says: "maxDate disables the days after it and not its own",
      about: "prop maxDate",
      fixture: calendar({ maxDate: "2025-01-02" }),
      assert: (rendered) => {
        expect(disabledIn(rendered), "2025-01-02").toEqual(["2025-01-03"]);
        rendered.update({ maxDate: undefined });
        expect(disabledIn(rendered), "none").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.max-date.next",
      says: "the next control is disabled while the day after the last one shown is after maxDate",
      about: "prop maxDate",
      fixture: calendar({ maxDate: "2025-01-03" }),
      assert: (rendered) => {
        const states = () =>
          (["previous", "next"] as const).map((direction) => {
            const control = turnOf(rendered, direction);
            return [control.disabled, control.hasAttribute("data-disabled")];
          });
        expect(states(), "the last day").toEqual([
          [false, false],
          [true, true],
        ]);
        rendered.update({ maxDate: "2025-01-04" });
        expect(states(), "the day after").toEqual([
          [false, false],
          [false, false],
        ]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.number-of-days.range",
      says: "numberOfDays is how many days are shown, seven unless given",
      about: "prop numberOfDays",
      fixture: calendar({ numberOfDays: undefined }),
      assert: (rendered) => {
        expect(datesIn(rendered), "unset").toHaveLength(7);
        rendered.update({ numberOfDays: 2 });
        expect(datesIn(rendered), "two").toEqual(["2025-01-01", "2025-01-02"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.month-label-format.tokens",
      says: "monthLabelFormat writes the month of each day from format tokens, MMM unless given",
      about: "prop monthLabelFormat",
      fixture: calendar({ numberOfDays: 1 }),
      assert: (rendered) => {
        expect(textsIn(rendered, "dayMonth"), "unset").toEqual(["Jan"]);
        rendered.update({ monthLabelFormat: "MMMM YY" });
        expect(textsIn(rendered, "dayMonth"), "given").toEqual(["January 25"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.month-label-format.function",
      says: "a monthLabelFormat that is a function gets each day and writes its label",
      about: "prop monthLabelFormat",
      fixture: calendar({ numberOfDays: 2, monthLabelFormat: (date) => `of ${date}` }),
      assert: (rendered) => {
        expect(textsIn(rendered, "dayMonth")).toEqual(["of 2025-01-01", "of 2025-01-02"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.locale.label",
      says: "the months are written in the locale of the calendar",
      about: "prop locale",
      fixture: calendar({ numberOfDays: 1, monthLabelFormat: "MMMM", locale: "ru" }),
      assert: (rendered) => {
        expect(textsIn(rendered, "dayMonth"), "ru").toEqual(["январь"]);
        rendered.update({ locale: "de" });
        expect(textsIn(rendered, "dayMonth"), "de").toEqual(["Januar"]);
      },
      status: "holds",
    },
    ...turns.flatMap(({ direction, name, opposite, beyond, props, arrow }): MiniCalendarEntry[] => [
      {
        id: `MiniCalendar.on-${direction}.press`,
        says: `a press on the ${direction} control calls ${props.press} once, before onDateChange, and no other press does`,
        about: `prop ${props.press}`,
        fixture: calendar(),
        assert: async (rendered) => {
          const heard = heardFrom(rendered, [props.press, "onDateChange"]);
          await press(turnOf(rendered, direction));
          expect(heard, direction).toEqual([props.press, `onDateChange ${beyond}`]);
          heard.length = 0;
          await press(turnOf(rendered, opposite));
          await press(dayOf(rendered, "2025-01-02"));
          expect(
            heard.filter((call) => call === props.press),
            "other presses",
          ).toEqual([]);
        },
        status: "holds",
      },
      {
        id: `MiniCalendar.${direction}-control-props.name`,
        says: `the ${direction} control is named ${name} unless ${props.given} give an aria-label`,
        about: `prop ${props.given}`,
        fixture: calendar(),
        assert: (rendered) => {
          const named = () => turnOf(rendered, direction).ariaLabel;
          expect(named(), "unset").toBe(name);
          rendered.update({ [props.given]: { "aria-label": "Given" } });
          expect(named(), "given").toBe("Given");
          rendered.update({ [props.given]: { title: "other" } });
          expect(named(), "props without a name").toBe(name);
        },
        status: "holds",
        decision: "Q117",
      },
      {
        id: `MiniCalendar.${direction}-control-props.given`,
        says: `${props.given} give the ${direction} control attributes, and a class and a style beside the calendar's own`,
        about: `prop ${props.given}`,
        fixture: untypedCalendar({
          styles: { control: { "letter-spacing": "3px" } },
          [props.given]: { "data-given": "yes", class: "given", style: { color: salmon } },
        }),
        assert: (rendered) => {
          const control = turnOf(rendered, direction);
          expect(control.dataset.given, "an attribute").toBe("yes");
          expect(control.classList.contains("given"), "the class").toBe(true);
          expect(
            control.classList.contains(rendered.classOf({ part: "control" })),
            "the stable class beside it",
          ).toBe(true);
          expect(computed(control, "color"), "the style").toBe(salmon);
          expect(computed(control, "letter-spacing"), "styles beside it").toBe("3px");
          expect(turnOf(rendered, opposite).dataset.given, "the other").toBe(undefined);
        },
        status: "holds",
      },
      {
        id: `MiniCalendar.${direction}-control-props.children`,
        says: `the children of ${props.given} take the place of the arrow, and nothing in them leaves it`,
        about: `prop ${props.given}`,
        fixture: calendar(),
        assert: (rendered) => {
          const content = () => {
            const control = turnOf(rendered, direction);
            return [control.textContent, control.querySelectorAll("svg").length];
          };
          expect(content(), "unset").toEqual(["", 1]);
          rendered.update({ [props.given]: { children: "given" } });
          expect(content(), "given").toEqual(["given", 0]);
          rendered.update({ [props.given]: { children: "" } });
          expect(content(), "empty").toEqual(["", 1]);
        },
        status: "holds",
      },
      {
        id: `MiniCalendar.${direction}-control-props.behaviour`,
        says: `an onClick of ${props.given} replaces the turn, and their disabled wins over the limits`,
        about: `prop ${props.given}`,
        fixture: calendar({ minDate: "2025-01-01", maxDate: "2025-01-03" }),
        assert: async (rendered) => {
          const heard = heardFrom(rendered, [props.press, "onDateChange"]);
          rendered.update({
            [props.given]: { disabled: false, onClick: () => heard.push("own") },
          });
          expect(turnOf(rendered, direction).disabled, "disabled").toBe(false);
          await press(turnOf(rendered, direction));
          expect(heard, "heard").toEqual(["own"]);
        },
        status: "holds",
      },
      {
        id: `MiniCalendar.${direction}-control.arrow`,
        says: `the arrow of the ${direction} control points away from the days, from right to left too`,
        about: "part control",
        fixture: calendar(),
        assert: (rendered) => {
          const turned = () => {
            const drawn = turnOf(rendered, direction).firstElementChild;
            if (drawn === null) throw new Error("The control has no arrow.");
            return angleOf(drawn);
          };
          expect(turned(), "left to right").toBe(arrow.ltr);
          rendered.container.dir = "rtl";
          const mirrored = turned();
          rendered.container.removeAttribute("dir");
          expect(mirrored, "right to left").toBe(arrow.rtl);
        },
        status: "holds",
      },
    ]),
    {
      id: "MiniCalendar.get-day-props.given",
      says: "getDayProps gets each day and gives its button attributes, and a class and a style beside the calendar's own",
      about: "prop getDayProps",
      fixture: calendar({
        styles: { day: { "letter-spacing": "3px" } },
        getDayProps: (date) =>
          date === "2025-01-02"
            ? { "data-day": date, class: "given", style: { color: salmon } }
            : undefined,
      }),
      assert: (rendered) => {
        const given = dayOf(rendered, "2025-01-02");
        expect(given.dataset.day, "an attribute").toBe("2025-01-02");
        expect(given.classList.contains("given"), "the class").toBe(true);
        expect(given.classList.contains(rendered.classOf(dayPart)), "the stable class").toBe(true);
        expect(computed(given, "color"), "the style").toBe(salmon);
        expect(computed(given, "letter-spacing"), "styles beside it").toBe("3px");
        expect(dayOf(rendered, "2025-01-01").dataset.day, "another day").toBe(undefined);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.get-day-props.on-click",
      says: "an onClick that getDayProps gives runs before onChange",
      about: "prop getDayProps",
      fixture: calendar(),
      assert: async (rendered) => {
        const heard = heardFrom(rendered, ["onChange"]);
        rendered.update({
          getDayProps: (date: string) => ({ onClick: () => heard.push(`own ${date}`) }),
        });
        await press(dayOf(rendered, "2025-01-02"));
        expect(heard).toEqual(["own 2025-01-02", "onChange 2025-01-02"]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.get-day-props.disabled",
      says: "a disabled that getDayProps gives wins over the limits, and data-disabled still tells the limit",
      about: "prop getDayProps",
      fixture: calendar({
        maxDate: "2025-01-02",
        getDayProps: (date) => ({ disabled: date === "2025-01-01" }),
      }),
      assert: (rendered) => {
        expect(
          buttonsIn(rendered, "day").map((day) => [
            day.disabled,
            day.hasAttribute("data-disabled"),
          ]),
        ).toEqual([
          [true, false],
          [false, false],
          [false, true],
        ]);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.size.scale",
      says: "size sets the font size, from 12 to 20 pixels for xs to xl, 14 with none, and any length, and the controls, the days and the gap in a day grow with it",
      about: "prop size",
      fixture: calendar(),
      assert: (rendered) => {
        const { at, root, update } = rendered;
        const sizes = () => [
          computed(root, "font-size"),
          computed(at({ part: "control" }), "width"),
          computed(at(dayPart), "min-width"),
          computed(at(dayPart), "row-gap"),
        ];
        expect(sizes(), "none").toEqual(["14px", "28px", "42px", "7px"]);
        for (const [size, expected] of Object.entries({
          xs: ["12px", "24px", "36px", "6px"],
          sm: ["14px", "28px", "42px", "7px"],
          md: ["16px", "32px", "48px", "8px"],
          lg: ["18px", "36px", "54px", "9px"],
          xl: ["20px", "40px", "60px", "10px"],
          "2rem": ["32px", "64px", "96px", "16px"],
        })) {
          update({ size });
          expect(sizes(), size).toEqual(expected);
        }
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.size.variable",
      says: "--mini-calendar-font-size on the root sets its font size",
      about: "variable --mini-calendar-font-size",
      fixture: calendar({ vars: () => ({ root: { "--mini-calendar-font-size": "22px" } }) }),
      assert: ({ root }) => {
        expect(computed(root, "font-size")).toBe("22px");
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.disabled.group",
      says: "inside a disabled fieldset the controls and the days look as disabled ones do",
      about: "every part",
      fixture: calendar({ ...stillControls, minDate: "2025-01-02" }),
      assert: (rendered) => {
        const { container } = rendered;
        const looks = () =>
          [turnOf(rendered, "next"), dayOf(rendered, "2025-01-02")].map(dimmedLook);
        const disabled = [turnOf(rendered, "previous"), dayOf(rendered, "2025-01-01")].map(
          dimmedLook,
        );
        const enabled = looks();
        const group = document.createElement("fieldset");
        group.disabled = true;
        container.replaceWith(group);
        group.append(container);
        const grouped = looks();
        group.replaceWith(container);
        expect(grouped, "in a disabled fieldset").toEqual(disabled);
        expect(grouped, "against enabled ones").not.toEqual(enabled);
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.unstyled.keeps",
      says: "unstyled drops the look of every part and keeps the stable classes, the types, the names and the data attributes",
      about: "every part",
      fixture: calendar({ unstyled: true, value: "2025-01-01" }),
      assert: (rendered) => {
        const { at, classOf, root, update } = rendered;
        const layout = () => computed(root, "display");
        expect(layout(), "display").toBe("block");
        for (const part of reference.parts) {
          expect(at({ part }).classList.contains(classOf({ part })), part).toBe(true);
        }
        const day = dayOf(rendered, "2025-01-01");
        expect(day.getAttribute("type"), "type").toBe("button");
        expect(day.hasAttribute("data-selected"), "data-selected").toBe(true);
        expect(turnOf(rendered, "next").ariaLabel, "name").toBe("Next");
        update({ unstyled: false });
        expect(layout(), "display with the look").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "MiniCalendar.accessibility.axe",
      says: "a calendar, and one with a selected day and disabled ones, have no accessibility violation",
      about: "every part",
      fixture: fixture("MiniCalendar", {
        date: "2025-01-01",
        numberOfDays: 3,
        ...stillControls,
      }),
      assert: async ({ axe, update }) => {
        expect(await axe(), "a plain calendar").toEqual([]);
        update({ value: "2025-01-02", minDate: "2025-01-02" });
        expect(await axe(), "selected and disabled").toEqual([]);
      },
      status: "holds",
    },
  ],
};
