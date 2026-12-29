import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { MonthPicker, OsechiProvider, QuarterPicker, YearPicker, createCalendar } =
  await builtLibraries<LibraryExports>();

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const named = (name: string) => {
    const found = [...host.querySelectorAll<HTMLElement>("button")].find(
      (each) => each.textContent === name,
    );
    if (found === undefined) throw new Error(`No button is named ${name}.`);
    return found;
  };
  return {
    named,
    press: (name: string) => userEvent.click(named(name)),
    marked: (mark: string) =>
      [...host.querySelectorAll(`[data-${mark}]`)].map((each) => each.textContent),
    label: () => host.querySelector("[data-level-control]")?.textContent,
    drawn: (selector: string) => {
      const found = host.querySelector<HTMLElement>(selector);
      if (found === null) throw new Error(`Nothing matches ${selector}.`);
      return found;
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

type Given = {
  readonly type?: "default" | "multiple" | "range";
  readonly value?: unknown;
  readonly defaultValue?: unknown;
  readonly onChange?: (value: unknown) => void;
  readonly onDateChange?: (date: unknown) => void;
  readonly allowDeselect?: boolean;
  readonly allowSingleDateInRange?: boolean;
  readonly presets?: unknown;
  readonly maxDate?: string;
  readonly mt?: number;
};

const pickers = [
  {
    name: "MonthPicker",
    draw: (props: Given) => <MonthPicker defaultDate="2022-04-11" {...(props as object)} />,
    names: ["Feb", "Mar", "Apr", "May"],
    dates: ["2022-02-01", "2022-03-01", "2022-04-01", "2022-05-01"],
    inside: "2022-03-20",
    label: "2022",
    elsewhere: { date: "2030-06-12", asked: "2030-06-12", name: "Jun", label: "2030" },
  },
  {
    name: "QuarterPicker",
    draw: (props: Given) => <QuarterPicker defaultDate="2022-04-11" {...(props as object)} />,
    names: ["Q1", "Q2", "Q3", "Q4"],
    dates: ["2022-01-01", "2022-04-01", "2022-07-01", "2022-10-01"],
    inside: "2022-05-20",
    label: "2022",
    elsewhere: { date: "2030-06-12", asked: "2030-04-01", name: "Q2", label: "2030" },
  },
  {
    name: "YearPicker",
    draw: (props: Given) => <YearPicker defaultDate="2022-04-11" {...(props as object)} />,
    names: ["2021", "2022", "2023", "2024"],
    dates: ["2021-01-01", "2022-01-01", "2023-01-01", "2024-01-01"],
    inside: "2022-03-20",
    label: "2020 – 2029",
    elsewhere: { date: "2035-06-12", asked: "2035-06-12", name: "2035", label: "2030 – 2039" },
  },
] as const;

test.each(pickers)(
  "$name picks one control, stays on its level and marks the control a value lies in",
  async ({ draw, names, dates, inside, label }) => {
    const onChange = vi.fn();
    const [value, setValue] = createSignal<string | undefined>(undefined);
    using page = mounted(() =>
      draw({
        get value() {
          return value();
        },
        allowDeselect: true,
        onChange,
      }),
    );
    await page.press(names[2]);
    expect(onChange).toHaveBeenLastCalledWith(dates[2]);
    expect(page.marked("selected")).toEqual([names[2]]);
    expect(page.label()).toBe(label);
    await page.press(names[2]);
    expect(onChange).toHaveBeenLastCalledWith(null);
    setValue(inside);
    flush();
    expect(page.marked("selected")).toEqual([names[1]]);
    await page.press(names[1]);
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(page.marked("selected")).toEqual([names[1]]);
  },
);

test.each(pickers)(
  "$name adds and takes out several controls",
  async ({ draw, names, dates, inside }) => {
    const onChange = vi.fn();
    using page = mounted(() => draw({ type: "multiple", defaultValue: [inside], onChange }));
    await page.press(names[0]);
    expect(onChange).toHaveBeenLastCalledWith([inside, dates[0]]);
    expect(page.marked("selected")).toEqual([names[0], names[1]]);
    await page.press(names[1]);
    expect(onChange).toHaveBeenLastCalledWith([dates[0]]);
  },
);

test.each(pickers)(
  "$name previews a range up to the pointer, but not to a disabled control, and orders its ends",
  async ({ draw, names, dates }) => {
    const onChange = vi.fn();
    using page = mounted(() => draw({ type: "range", maxDate: dates[2], onChange }));
    await page.press(names[1]);
    expect(onChange).toHaveBeenLastCalledWith([dates[1], null]);
    await userEvent.hover(page.named(names[2]));
    expect(page.marked("in-range")).toEqual([names[2]]);
    await userEvent.hover(page.named(names[3]), { force: true });
    expect(page.marked("in-range")).toEqual([names[2]]);
    await page.press(names[0]);
    expect(onChange).toHaveBeenLastCalledWith([dates[0], dates[1]]);
    expect(page.marked("first-in-range")).toEqual([names[0]]);
    expect(page.marked("last-in-range")).toEqual([names[1]]);
  },
);

test.each(pickers)(
  "$name takes a range of one control only with allowSingleDateInRange",
  async ({ draw, names, dates }) => {
    const onChange = vi.fn();
    using page = mounted(() => draw({ type: "range", onChange }));
    await page.press(names[1]);
    await page.press(names[1]);
    expect(onChange).toHaveBeenLastCalledWith([null, null]);
    using single = mounted(() => draw({ type: "range", allowSingleDateInRange: true, onChange }));
    await single.press(names[1]);
    await single.press(names[1]);
    expect(onChange).toHaveBeenLastCalledWith([dates[1], dates[1]]);
  },
);

test.each(pickers)(
  "$name shows the page of a preset and selects it",
  async ({ draw, elsewhere }) => {
    const onChange = vi.fn();
    const onDateChange = vi.fn();
    using page = mounted(() =>
      draw({ onChange, onDateChange, presets: [{ label: "Later", value: elsewhere.date }] }),
    );
    await page.press("Later");
    expect(onDateChange).toHaveBeenLastCalledWith(elsewhere.asked);
    expect(onChange).toHaveBeenLastCalledWith(elsewhere.asked);
    expect(page.label()).toBe(elsewhere.label);
    expect(page.marked("selected")).toEqual([elsewhere.name]);
  },
);

test("the months never show days, whatever level the app or a controller asks for", async () => {
  const onMonthSelect = vi.fn();
  const calendar = createCalendar({ defaultDate: "2024-06-15", defaultLevel: "month" });
  using page = mounted(() => <MonthPicker controller={calendar} onMonthSelect={onMonthSelect} />);
  expect(page.label()).toBe("2024");
  calendar.setLevel("month");
  flush();
  await page.press("Feb");
  expect(onMonthSelect).toHaveBeenLastCalledWith("2024-02-01");
  expect(calendar.getDate()).toBe("2024-06-15");
  expect(page.label()).toBe("2024");
  await page.press("2024");
  await page.press("2021");
  expect(page.label()).toBe("2021");
  expect(page.marked("selected")).toEqual([]);
});

test.each(pickers)(
  "a highest level that the theme gives to every calendar leaves the controls of $name",
  async ({ draw, names, dates }) => {
    const drawn = "Calendar";
    const onChange = vi.fn();
    using page = mounted(() => (
      <OsechiProvider theme={{ components: { [drawn]: { defaultProps: { maxLevel: "month" } } } }}>
        {draw({ onChange })}
      </OsechiProvider>
    ));
    await page.press(names[2]);
    expect(onChange).toHaveBeenLastCalledWith(dates[2]);
  },
);

test.each(pickers)(
  "a style prop of $name with presets styles its box and leaves the theme's style of the calendar inside",
  ({ name, draw, dates }) => {
    const drawn = "Calendar";
    const theme = { components: { [drawn]: { styles: { root: { margin: "10px" } } } } };
    using page = mounted(() => (
      <OsechiProvider theme={theme}>
        {draw({ presets: [{ value: dates[0], label: "Now" }], mt: 20 })}
      </OsechiProvider>
    ));
    const calendar = page.drawn(`.osechi-${name}-root`);
    expect(calendar.parentElement?.closest("[class*='sx-mt']")).not.toBeNull();
    expect(calendar.classList.contains("sx-mt")).toBe(false);
    expect(calendar.style.marginTop).toBe("10px");
  },
);

test("one month marks its year among the years, and a year of getYearControlProps wins", async () => {
  using page = mounted(() => (
    <MonthPicker defaultLevel="decade" defaultDate="2022-04-11" defaultValue="2024-03-01" />
  ));
  expect(page.marked("selected")).toEqual(["2024"]);
  using given = mounted(() => (
    <MonthPicker
      defaultLevel="decade"
      defaultDate="2022-04-11"
      defaultValue="2024-03-01"
      getYearControlProps={(date) => ({ selected: date === "2021-01-01" })}
    />
  ));
  expect(given.marked("selected")).toEqual(["2021"]);
});

test("the quarters tell the app of a press and of the pointer, and turn the year from an arrow key", async () => {
  const told: string[] = [];
  using page = mounted(() => (
    <QuarterPicker
      defaultDate="2022-04-11"
      onChange={(date) => told.push(`change ${date}`)}
      onQuarterSelect={(date) => told.push(`select ${date}`)}
      onQuarterMouseEnter={(_, date) => told.push(`enter ${date}`)}
      onDateChange={(date) => told.push(`date ${date}`)}
    />
  ));
  await page.press("Q4");
  expect(told).toEqual(["enter 2022-10-01", "change 2022-10-01", "select 2022-10-01"]);
  expect(page.label()).toBe("2022");
  await userEvent.keyboard("{ArrowRight}");
  expect(page.label()).toBe("2023");
  expect(document.activeElement).toBe(page.named("Q1"));
  await page.press("2023");
  await page.press("2021");
  expect(page.label()).toBe("2021");
  expect(page.marked("selected")).toEqual([]);
});

test("QuarterPicker leaves Ctrl and Command with an arrow to the page", async () => {
  const onDateChange = vi.fn();
  using page = mounted(() => (
    <QuarterPicker defaultDate="2022-04-11" onDateChange={onDateChange} />
  ));
  page.named("Q2").focus();
  await userEvent.keyboard("{Control>}{ArrowDown}{/Control}{Meta>}{ArrowDown}{/Meta}");
  await userEvent.keyboard("{Control>}{Shift>}{ArrowDown}{/Shift}{/Control}");
  expect(page.label()).toBe("2022");
  expect(onDateChange).not.toHaveBeenCalled();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(page.named("Q3"));
});
