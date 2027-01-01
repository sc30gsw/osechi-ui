import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { DatesProvider, OsechiProvider, WeekPicker } = await builtLibraries<LibraryExports>();

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const weeks = () => [...host.querySelectorAll<HTMLButtonElement>("button[data-week-control]")];
  const button = (name: string) => {
    const found = [...host.querySelectorAll("button")].find(
      (each) => (each.ariaLabel ?? each.textContent) === name,
    );
    if (found === undefined) throw new Error(`No button is named ${name}.`);
    return found;
  };
  const week = (number: string) => {
    const found = weeks().find((each) => each.textContent === number);
    if (found === undefined) throw new Error(`No week has the number ${number}.`);
    return found;
  };
  return {
    button,
    week,
    focused: () => document.activeElement?.textContent,
    picked: () =>
      weeks()
        .filter((each) => each.matches("[data-selected]"))
        .map((each) => each.textContent),
    label: () => host.querySelector("[data-level-control]")?.textContent,
    hoveredDays: () => host.querySelectorAll("button[data-week-hovered]").length,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("a highest level that the theme gives to every calendar holds in a WeekPicker too", () => {
  const drawn = "Calendar";
  using page = mounted(() => (
    <OsechiProvider theme={{ components: { [drawn]: { defaultProps: { maxLevel: "month" } } } }}>
      <WeekPicker defaultDate="2022-04-11" />
    </OsechiProvider>
  ));
  expect(page.label()).toBe("April 2022");
  expect(() => page.button("April 2022")).toThrow("No button");
});

test("ArrowDown and ArrowUp go from week to week, past the ones that are off, and turn the month at its ends", async () => {
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      getWeekControlProps={(first) => ({ disabled: first === "2022-04-11" })}
    />
  ));
  page.week("14").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(page.focused(), "past week 15").toBe("16");
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  expect(page.focused(), "the first week").toBe("13");
  await userEvent.keyboard("{ArrowUp}");
  expect(page.label()).toBe("March 2022");
  expect(page.focused(), "the week before, in the month before").toBe("12");
  await userEvent.keyboard("{ArrowRight}{ArrowLeft}{Home}{End}");
  expect(page.focused(), "the other keys").toBe("12");
});

test("an arrow that finds no week that is on stays where it is", async () => {
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      getWeekControlProps={(first) => ({ disabled: first > "2022-05-02" })}
    />
  ));
  page.week("18").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(page.label()).toBe("April 2022");
  expect(page.focused()).toBe("18");
});

test("Ctrl with an arrow turns the year and keeps the focus on a week", async () => {
  using page = mounted(() => <WeekPicker defaultDate="2022-04-11" />);
  page.week("15").focus();
  await userEvent.keyboard("{Control>}{ArrowDown}{/Control}");
  expect(page.label()).toBe("April 2023");
  expect(document.activeElement?.matches("[data-week-control]")).toBe(true);
});

test("Enter and Space pick the week that has the focus", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <WeekPicker defaultDate="2022-04-11" type="multiple" onChange={onChange} />
  ));
  page.week("14").focus();
  await userEvent.keyboard("{Enter}{ArrowDown} ");
  expect(onChange.mock.calls.flat()).toEqual([["2022-04-04"], ["2022-04-04", "2022-04-11"]]);
  expect(page.picked()).toEqual(["14", "15"]);
});

test("a press on a day of a week that is off picks nothing, even when the app turns the day on", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      getWeekControlProps={() => ({ disabled: true })}
      getDayProps={() => ({ disabled: false })}
      onChange={onChange}
    />
  ));
  await userEvent.click(page.button("13 April 2022"));
  expect(onChange).not.toHaveBeenCalled();
});

test("the pointer marks the whole week, from its number and from its days, until it leaves", async () => {
  using page = mounted(() => (
    <>
      <WeekPicker defaultDate="2022-04-11" />
      <button type="button">Outside</button>
    </>
  ));
  await userEvent.hover(page.week("15"));
  expect(page.hoveredDays()).toBe(7);
  expect(page.button("13 April 2022").matches("[data-week-hovered]")).toBe(true);
  await userEvent.hover(page.button("20 April 2022"));
  expect(page.button("18 April 2022").matches("[data-week-hovered]")).toBe(true);
  await userEvent.hover(page.button("Outside"));
  expect(page.hoveredDays()).toBe(0);
});

test("a range shows where it would end while the pointer moves over the weeks", async () => {
  using page = mounted(() => <WeekPicker defaultDate="2022-04-11" type="range" />);
  await userEvent.click(page.week("14"));
  await userEvent.hover(page.week("16"));
  expect(page.button("13 April 2022").matches("[data-in-range]")).toBe(true);
  expect(page.button("27 April 2022").matches("[data-in-range]")).toBe(false);
});

test("the handlers of getWeekControlProps run before the week is picked", async () => {
  const told: string[] = [];
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      getWeekControlProps={(first) => ({
        onClick: () => told.push(`click ${first}`),
        onKeyDown: () => told.push(`key ${first}`),
        onMouseEnter: () => told.push(`enter ${first}`),
      })}
      onChange={(week) => told.push(`change ${week}`)}
    />
  ));
  await userEvent.hover(page.button("April 2022"));
  await userEvent.click(page.week("15"));
  await userEvent.keyboard("{ArrowDown}");
  expect(told.slice(told.lastIndexOf("enter 2022-04-11"))).toEqual([
    "enter 2022-04-11",
    "click 2022-04-11",
    "change 2022-04-11",
    "key 2022-04-11",
  ]);
  expect(page.focused()).toBe("16");
});

test("a preset turns to the month of its date, not to the one its week starts in", async () => {
  const told: string[] = [];
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      presets={[{ label: "June", value: "2022-06-01" }]}
      onChange={(week) => told.push(`change ${week}`)}
      onDateChange={(date) => told.push(`date ${date}`)}
    />
  ));
  await userEvent.click(page.button("June"));
  expect(page.label()).toBe("June 2022");
  expect(told).toEqual(["date 2022-06-01", "change 2022-05-30"]);
});

test("the first day of the week comes from DatesProvider, and a value the app holds follows a change of it", () => {
  const [first, setFirst] = createSignal<0 | 1>(1);
  using page = mounted(() => (
    <DatesProvider settings={{ firstDayOfWeek: first() }}>
      <WeekPicker defaultDate="2022-04-11" value="2022-04-17" />
    </DatesProvider>
  ));
  expect(page.button("15, 11 April 2022 – 17 April 2022").matches("[data-selected]")).toBe(true);
  setFirst(0);
  flush();
  expect(page.button("16, 17 April 2022 – 23 April 2022").matches("[data-selected]")).toBe(true);
});

test("a picked week stays marked when the first day of the week changes, and a second press takes it back", async () => {
  const [first, setFirst] = createSignal<0 | 1>(1);
  const told: (string | null)[] = [];
  using page = mounted(() => (
    <WeekPicker
      allowDeselect
      defaultDate="2022-04-11"
      firstDayOfWeek={first()}
      onChange={(week) => told.push(week)}
    />
  ));
  await userEvent.click(page.button("13 April 2022"));
  setFirst(0);
  flush();
  expect(page.button("15, 10 April 2022 – 16 April 2022").matches("[data-selected]")).toBe(true);
  await userEvent.click(page.button("13 April 2022"));
  expect(told).toEqual(["2022-04-11", null]);
});

test("a pointer that stays in one week asks getDayProps for nothing again", async () => {
  let asked = 0;
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      getDayProps={() => {
        asked += 1;
        return {};
      }}
    />
  ));
  await userEvent.hover(page.button("13 April 2022"));
  flush();
  asked = 0;
  await userEvent.hover(page.button("14 April 2022"));
  flush();
  expect(asked).toBe(0);
});

test("the arrow up goes to a week of the month before that minDate cuts", async () => {
  using page = mounted(() => <WeekPicker defaultDate="2022-04-11" minDate="2022-03-23" />);
  page.button("13, 28 March 2022 – 3 April 2022").focus();
  await userEvent.keyboard("{ArrowUp}");
  expect(page.label()).toBe("March 2022");
  expect(document.activeElement?.getAttribute("aria-label")).toBe(
    "12, 21 March 2022 – 27 March 2022",
  );
});

test("selected of getWeekControlProps marks the days of its week, or takes their mark away", async () => {
  const marks: Record<string, { selected: boolean }> = {
    "2022-04-11": { selected: false },
    "2022-04-18": { selected: true },
  };
  using page = mounted(() => (
    <WeekPicker
      defaultDate="2022-04-11"
      value="2022-04-11"
      getWeekControlProps={(first) => marks[first]}
    />
  ));
  const isMarked = (name: string) => page.button(name).matches("[data-selected]");
  expect(page.picked()).toEqual(["16"]);
  expect(isMarked("13 April 2022"), "the week of the value").toBe(false);
  expect(isMarked("20 April 2022"), "the week the app marks").toBe(true);
  expect(page.week("15").closest("td")?.dataset.week).toBeUndefined();
});
