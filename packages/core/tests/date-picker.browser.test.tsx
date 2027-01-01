import type { ComponentProps, JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createRoot, createSignal, flush, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { DatePicker, OsechiProvider, createCalendar } = await builtLibraries<LibraryExports>();

type PickerProps = ComponentProps<typeof DatePicker>;

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const one = (selector: string) => {
    const found = host.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`No ${selector} is on the page.`);
    return found;
  };
  const day = (date: string) => one(`button[data-date="${date}"], [aria-label="${date}"]`);
  const marked = (mark: string) =>
    [...host.querySelectorAll(`[data-${mark}]`)].map((each) => each.textContent);
  return {
    host,
    one,
    day,
    marked,
    press: (date: string) => userEvent.click(day(date)),
    preset: (label: string) =>
      [...host.querySelectorAll<HTMLElement>("[data-preset]")].find(
        (each) => each.textContent === label,
      ) ?? one("[data-missing-preset]"),
    label: () => one("[data-level-control]").textContent,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const april = { defaultDate: "2022-04-11", getDayAriaLabel: (date: string) => date };

test("a press selects one date, and a press on another selects that one", async () => {
  const onChange = vi.fn();
  using page = mounted(() => <DatePicker {...april} onChange={onChange} />);
  expect(page.marked("selected")).toEqual([]);
  await page.press("2022-04-12");
  expect(page.marked("selected")).toEqual(["12"]);
  await page.press("2022-04-20");
  await page.press("2022-04-20");
  expect(page.marked("selected")).toEqual(["20"]);
  expect(onChange.mock.calls).toEqual([["2022-04-12"], ["2022-04-20"], ["2022-04-20"]]);
});

test("allowDeselect takes the selected date back at a second press", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <DatePicker {...april} allowDeselect defaultValue="2022-04-12" onChange={onChange} />
  ));
  await page.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith(null);
  expect(page.marked("selected")).toEqual([]);
});

test("a value the app holds changes only when the app gives another", async () => {
  const onChange = vi.fn();
  const [value, setValue] = createSignal("2022-04-11");
  using page = mounted(() => <DatePicker {...april} value={value()} onChange={onChange} />);
  await page.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith("2022-04-12");
  expect(page.marked("selected")).toEqual(["11"]);
  setValue("2022-04-12");
  flush();
  expect(page.marked("selected")).toEqual(["12"]);
});

test("several dates are added and taken out one by one", async () => {
  const onChange = vi.fn();
  using page = mounted(() => <DatePicker {...april} type="multiple" onChange={onChange} />);
  await page.press("2022-04-12");
  await page.press("2022-04-05");
  expect(page.marked("selected")).toEqual(["5", "12"]);
  expect(onChange).toHaveBeenLastCalledWith(["2022-04-12", "2022-04-05"]);
  await page.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith(["2022-04-05"]);
  expect(page.marked("selected")).toEqual(["5"]);
});

test("a range takes its start and its end, and previews the days up to the pointer", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <>
      <DatePicker {...april} type="range" onChange={onChange} />
      <p>Elsewhere</p>
    </>
  ));
  await page.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith(["2022-04-12", null]);
  await userEvent.hover(page.day("2022-04-14"));
  expect(page.marked("in-range")).toEqual(["12", "13", "14"]);
  await userEvent.hover(page.day("2022-04-10"));
  expect(page.marked("in-range")).toEqual(["10", "11", "12"]);
  expect(page.marked("last-in-range")).toEqual(["12"]);
  await userEvent.hover(page.one("p"));
  expect(page.marked("in-range")).toEqual([]);
  await page.press("2022-04-10");
  expect(onChange).toHaveBeenLastCalledWith(["2022-04-10", "2022-04-12"]);
  expect(page.marked("first-in-range")).toEqual(["10"]);
  expect(page.marked("last-in-range")).toEqual(["12"]);
});

test("the preview of a range stays where it was over a disabled day", async () => {
  using page = mounted(() => (
    <DatePicker {...april} type="range" excludeDate={(date) => date === "2022-04-15"} />
  ));
  await page.press("2022-04-12");
  await userEvent.hover(page.day("2022-04-14"));
  await userEvent.hover(page.day("2022-04-15"), { force: true });
  expect(page.marked("in-range")).toEqual(["12", "13", "14"]);
});

test("a second press on the start empties the range, or ends it there with allowSingleDateInRange", async () => {
  const onChange = vi.fn();
  using page = mounted(() => <DatePicker {...april} type="range" onChange={onChange} />);
  await page.press("2022-04-12");
  await page.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith([null, null]);
  using single = mounted(() => (
    <DatePicker {...april} type="range" allowSingleDateInRange onChange={onChange} />
  ));
  await single.press("2022-04-12");
  await single.press("2022-04-12");
  expect(onChange).toHaveBeenLastCalledWith(["2022-04-12", "2022-04-12"]);
});

test("a press on a day outside the month selects it and stays on the page", async () => {
  using page = mounted(() => <DatePicker {...april} />);
  await page.press("2022-05-01");
  expect(page.label()).toBe("April 2022");
  expect(page.marked("selected")).toEqual(["1"]);
});

test("a preset selects its value and shows its month, from any level", async () => {
  const told: string[] = [];
  using page = mounted(() => (
    <DatePicker
      {...april}
      defaultLevel="decade"
      onDateChange={(date) => told.push(date)}
      onLevelChange={(level) => told.push(level)}
      onChange={(value) => told.push(`picked ${value}`)}
      presets={[
        { label: "First", value: "2022-04-12" },
        { label: "Second", value: "2030-02-10" },
        { label: "None", value: null },
      ]}
    />
  ));
  await userEvent.click(page.preset("Second"));
  expect(told).toEqual(["2030-02-10", "month", "picked 2030-02-10"]);
  expect(page.label()).toBe("February 2030");
  expect(page.marked("selected")).toEqual(["10"]);
  await userEvent.click(page.preset("None"));
  expect(told.at(-1)).toBe("picked null");
  expect(page.label()).toBe("February 2030");
  expect(page.marked("selected")).toEqual([]);
});

test("an empty preset of several dates does nothing", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <DatePicker
      {...april}
      type="multiple"
      defaultLevel="year"
      onChange={onChange}
      presets={[{ label: "None", value: [] }]}
    />
  ));
  await userEvent.click(page.preset("None"));
  expect(onChange).not.toHaveBeenCalled();
  expect(page.label()).toBe("2022");
});

test("Tab reaches one preset, and the arrows move among them without picking", async () => {
  const onChange = vi.fn();
  using page = mounted(() => (
    <DatePicker
      {...april}
      onChange={onChange}
      presets={[
        { label: "First", value: "2022-04-12" },
        { label: "Second", value: "2022-04-13" },
      ]}
    />
  ));
  await userEvent.tab();
  expect(document.activeElement).toBe(page.preset("First"));
  await userEvent.keyboard("{ArrowUp}{ArrowDown}{ArrowDown}");
  expect(document.activeElement).toBe(page.preset("Second"));
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.tab();
  expect(document.activeElement).toBe(page.one('[data-direction="previous"]'));
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(page.preset("Second"));
  await userEvent.keyboard("{Enter}");
  expect(onChange).toHaveBeenLastCalledWith("2022-04-13");
});

test("the class, the style and the attributes go on the outermost element, with presets and without", () => {
  const given = { class: "mine", style: { "outline-width": "3px" }, id: "picker", m: 7 };
  const presets = [{ label: "First", value: "2022-04-12" }];
  using plain = mounted(() => <DatePicker {...april} {...given} />);
  using boxed = mounted(() => <DatePicker {...april} {...given} presets={presets} />);
  for (const page of [plain, boxed]) {
    const outer = page.host.firstElementChild;
    expect(outer?.id).toBe("picker");
    expect(page.host.querySelectorAll(".mine")).toHaveLength(1);
    expect(outer?.classList.contains("mine")).toBe(true);
    expect(outer).toHaveStyle("outline-width: 3px");
    expect(outer?.classList.contains("sx-m")).toBe(true);
  }
  expect(plain.one("[data-calendar]")).toBe(plain.host.firstElementChild);
  expect(boxed.one("[data-calendar]").parentElement).toBe(boxed.host.firstElementChild);
});

test("a change of type empties the value the picker holds, or starts again from defaultValue, and tells the app", async () => {
  const onChange = vi.fn();
  const [given, setGiven] = createSignal<PickerProps>({ type: "default" });
  using page = mounted(() => <DatePicker {...april} {...given()} onChange={onChange} />);
  await page.press("2022-04-12");
  setGiven({ type: "multiple" } as unknown as PickerProps);
  flush();
  expect(page.marked("selected")).toEqual([]);
  await expect.poll(() => onChange.mock.lastCall).toEqual([[]]);
  setGiven({ type: "range", defaultValue: ["2022-04-01", "2022-04-02"] } as unknown as PickerProps);
  flush();
  expect(page.marked("selected")).toEqual(["1", "2"]);
  await expect.poll(() => onChange.mock.lastCall).toEqual([["2022-04-01", "2022-04-02"]]);
  expect(onChange).toHaveBeenCalledTimes(3);
});

test("a highest level that the theme gives to every calendar holds in a DatePicker too", () => {
  const drawn = "Calendar";
  using page = mounted(() => (
    <OsechiProvider theme={{ components: { [drawn]: { defaultProps: { maxLevel: "year" } } } }}>
      <DatePicker {...april} defaultLevel="year" />
    </OsechiProvider>
  ));
  expect(page.label()).toBe("2022");
  expect(page.host.querySelector("button[data-level-control]")).toBeNull();
});

test("another prop given together with the same type leaves the dates the picker holds", async () => {
  const onChange = vi.fn();
  const [given, setGiven] = createSignal<PickerProps>({ type: "range", size: "sm" });
  using page = mounted(() => <DatePicker {...april} onChange={onChange} {...given()} />);
  await page.press("2022-04-11");
  setGiven({ type: "range", size: "lg" });
  flush();
  expect(page.marked("selected")).toEqual(["11"]);
  expect(onChange.mock.calls).toEqual([[["2022-04-11", null]]]);
});

test("a press that changes the type starts the dates again, with one call and no complaint of Solid's", async () => {
  const calendar = createRoot(() => createCalendar({ defaultDate: "2022-04-11" }));
  const onChange = vi.fn(() => calendar.setLevel("year"));
  using warnings = vi.spyOn(console, "warn");
  const [type, setType] = createSignal<"default" | "range">("default");
  using page = mounted(() => (
    <>
      <DatePicker {...april} type={type()} onChange={onChange} />
      <button type="button" data-turn="" onClick={() => setType("range")}>
        A range
      </button>
    </>
  ));
  await userEvent.click(page.one("[data-turn]"));
  flush();
  expect(onChange.mock.calls).toEqual([[[null, null]]]);
  expect(warnings).not.toHaveBeenCalled();
});

test("onChange may flush when a change of type starts the dates again, and Solid goes on after it", async () => {
  const [type, setType] = createSignal<"default" | "range">("default");
  const [told, setTold] = createSignal<unknown>("nothing");
  using page = mounted(() => (
    <>
      <DatePicker
        {...april}
        type={type()}
        defaultValue="2022-04-11"
        onChange={(value) => {
          setTold(value);
          flush();
        }}
      />
      <output>{JSON.stringify(told())}</output>
    </>
  ));
  setType("range");
  flush();
  await expect.poll(() => page.one("output").textContent).toBe("[null,null]");
  await page.press("2022-04-12");
  expect(page.one("output").textContent).toBe('["2022-04-12",null]');
});

test("a press whose handler changes the type picks the first date of the new type", async () => {
  const onChange = vi.fn();
  const [type, setType] = createSignal<"default" | "range">("default");
  using page = mounted(() => (
    <DatePicker
      {...april}
      type={type()}
      onChange={onChange}
      getDayProps={() => ({
        onClick: () => {
          setType("range");
          flush();
        },
      })}
    />
  ));
  await page.press("2022-04-12");
  await Promise.resolve();
  expect(page.marked("selected")).toEqual(["12"]);
  expect(onChange.mock.calls).toEqual([[["2022-04-12", null]]]);
});

test("a picker that goes away as its type changes asks for nothing", async () => {
  const onChange = vi.fn();
  const [type, setType] = createSignal<"default" | "range">("default");
  {
    using _page = mounted(() => <DatePicker {...april} type={type()} onChange={onChange} />);
    setType("range");
    flush();
  }
  await Promise.resolve();
  expect(onChange).not.toHaveBeenCalled();
});

test("the pointer over the days asks for no props again while no range has its start", async () => {
  const getDayProps = vi.fn(() => ({}));
  using page = mounted(() => <DatePicker {...april} getDayProps={getDayProps} />);
  getDayProps.mockClear();
  await userEvent.hover(page.day("2022-04-12"));
  await userEvent.hover(page.day("2022-04-15"));
  expect(getDayProps).not.toHaveBeenCalled();
});

test("the props of getDayProps win over the selection's, and its handlers run before the pick", async () => {
  const told: string[] = [];
  using page = mounted(() => (
    <DatePicker
      {...april}
      defaultValue="2022-04-12"
      onChange={(date) => told.push(`${date}`)}
      getDayProps={(date) => ({
        ...(date === "2022-04-12" ? { selected: false } : {}),
        onClick: () => told.push("pressed"),
      })}
    />
  ));
  expect(page.marked("selected")).toEqual([]);
  await page.press("2022-04-13");
  expect(told).toEqual(["pressed", "2022-04-13"]);
});

test("one date marks its month and its year", async () => {
  using page = mounted(() => (
    <DatePicker {...april} defaultValue="2022-02-03" defaultLevel="year" />
  ));
  expect(page.marked("selected")).toEqual(["Feb"]);
  await userEvent.click(page.one("[data-level-control]"));
  expect(page.marked("selected")).toEqual(["2022"]);
});

test("the days of other months are hidden once there are two columns, unless hideOutsideDates says otherwise", () => {
  const hidden = (given: PickerProps) => {
    using page = mounted(() => <DatePicker {...april} {...given} />);
    return page.marked("hidden").length > 0;
  };
  expect(hidden({})).toBe(false);
  expect(hidden({ numberOfColumns: 2 })).toBe(true);
  expect(hidden({ numberOfColumns: 2, hideOutsideDates: false })).toBe(false);
});

test("autofocus puts the focus on the outermost element, with presets and without", () => {
  const presets = [{ label: "First", value: "2022-04-12" }];
  for (const given of [{}, { presets }]) {
    using page = mounted(() => (
      <DatePicker {...april} {...given} id="picker" tabindex={0} autofocus />
    ));
    expect(document.activeElement).toBe(page.one("#picker"));
  }
});

test("a controller holds the page and the level, with presets too", async () => {
  const calendar = createCalendar({ defaultDate: "2024-06-15" });
  using page = mounted(() => (
    <DatePicker
      {...april}
      controller={calendar}
      defaultLevel="decade"
      presets={[{ value: "2030-02-10", label: "Preset" }]}
    />
  ));
  expect(page.label()).toBe("June 2024");
  await page.press("2024-06-06");
  expect(calendar.getDate()).toBe("2024-06-15");
  calendar.setLevel("year");
  flush();
  await userEvent.click(page.preset("Preset"));
  expect(calendar.getDate()).toBe("2030-02-10");
  expect(calendar.getLevel()).toBe("month");
});

test("a day whose own onClick takes the calendar off the page is still told", async () => {
  const onChange = vi.fn();
  const [isHere, setIsHere] = createSignal(true);
  using page = mounted(() => (
    <Show when={isHere()}>
      <DatePicker
        {...april}
        getDayProps={() => ({ onClick: () => setIsHere(false) })}
        onChange={onChange}
      />
    </Show>
  ));
  await page.press("2022-04-12");
  await expect.poll(() => page.host.textContent).toBe("");
  expect(onChange.mock.calls).toEqual([["2022-04-12"]]);
});
