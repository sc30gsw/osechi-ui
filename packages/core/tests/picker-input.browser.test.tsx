import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createRoot, createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalProps } from "#/src/Modal.tsx";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const {
  createDatePickerInput,
  DatePickerInput,
  MonthPickerInput,
  OsechiProvider,
  QuarterPickerInput,
  WeekPickerInput,
  YearPickerInput,
} = await builtLibraries<LibraryExports>();

function found<T>(thing: T | null | undefined): T {
  if (thing === null || thing === undefined) throw new Error("the page does not hold it");
  return thing;
}

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const input = () => found(host.querySelector<HTMLButtonElement>("[data-dates-input]"));
  const dropdown = () => document.querySelector<HTMLElement>('[role="dialog"]:not([hidden])');
  const button = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')].find(
      (each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
    );
  return {
    host,
    input,
    dropdown,
    button,
    sent: () => host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
    open: async () => {
      await userEvent.click(input());
      await expect.poll(dropdown).not.toBeNull();
    },
    pick: async (name: string) => {
      await userEvent.click(found(button(name)));
    },
    closed: () => expect.poll(dropdown).toBeNull(),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("a press opens the days of the value's month, and a picked day closes them, is told and is shown", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      label="Visit"
      name="visit"
      placeholder="Pick a day"
      defaultValue="2026-03-14"
      onChange={(day) => told.push(day)}
    />
  ));
  expect(shown.input().textContent).toBe("March 14, 2026");
  expect(shown.input().getAttribute("aria-expanded")).toBe("false");
  await shown.open();
  expect(shown.input().getAttribute("aria-expanded")).toBe("true");
  await shown.pick("20 March 2026");
  await shown.closed();
  expect(told).toEqual(["2026-03-20"]);
  expect(shown.input().textContent).toBe("March 20, 2026");
  expect(shown.sent()).toBe("2026-03-20");
});

test("a range stays open until it has both ends, and a close before that empties it", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      type="range"
      defaultDate="2026-03-01"
      placeholder="Pick the days"
      onChange={(range) => told.push(range)}
    />
  ));
  await shown.open();
  await shown.pick("10 March 2026");
  expect(shown.dropdown()).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  expect(shown.input().textContent).toBe("Pick the days");
  await shown.open();
  await shown.pick("10 March 2026");
  await shown.pick("12 March 2026");
  await shown.closed();
  expect(told).toEqual([
    ["2026-03-10", null],
    [null, null],
    ["2026-03-10", null],
    ["2026-03-10", "2026-03-12"],
  ]);
  expect(shown.input().textContent).toBe("March 10, 2026 – March 12, 2026");
});

test("a modal takes the picked days only when its button is pressed, and a close drops them", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      dropdownType="modal"
      type="multiple"
      label="Days"
      defaultDate="2026-03-01"
      onChange={(days) => told.push(days)}
    />
  ));
  await shown.open();
  await shown.pick("12 March 2026");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  expect(told).toEqual([]);
  await shown.open();
  await shown.pick("12 March 2026");
  await shown.pick("10 March 2026");
  await shown.pick("Save");
  await shown.closed();
  expect(told).toEqual([["2026-03-10", "2026-03-12"]]);
});

test("a modal keeps the picked days while the app changes something else that its disabled reads", async () => {
  const told: unknown[] = [];
  const [seats, setSeats] = createSignal(5);
  using shown = mounted(() => (
    <DatePickerInput
      dropdownType="modal"
      type="multiple"
      label="Days"
      defaultDate="2026-03-01"
      disabled={seats() < 1}
      onChange={(days) => told.push(days)}
    />
  ));
  await shown.open();
  await shown.pick("12 March 2026");
  setSeats(4);
  flush();
  await shown.pick("Save");
  await shown.closed();
  expect(told).toEqual([["2026-03-12"]]);
});

test("a modal is named by its input unless the app names it, and the open input says which element it controls", async () => {
  const [modalProps, setModalProps] = createSignal<Omit<ModalProps, "children" | "opened">>();
  using shown = mounted(() => (
    <DatePickerInput
      dropdownType="modal"
      label="Visit"
      placeholder="Pick a day"
      modalProps={modalProps()}
    />
  ));
  const names = () => {
    const dialog = found(shown.dropdown());
    const labels = (dialog.getAttribute("aria-labelledby") ?? "").split(" ").filter(Boolean);
    return [
      dialog.getAttribute("aria-label"),
      ...labels.map((id) => document.getElementById(id)?.textContent),
    ];
  };
  expect(shown.input().getAttribute("aria-controls")).toBeNull();
  await shown.open();
  expect(names()).toEqual([null, "Pick a day"]);
  const controlled = document.getElementById(shown.input().getAttribute("aria-controls") ?? "");
  expect(shown.dropdown()?.contains(controlled)).toBe(true);
  setModalProps({ label: "Choose days" });
  flush();
  expect(names()).toEqual([null, "Choose days"]);
  setModalProps({ label: true });
  flush();
  expect(names()).toEqual([null, "Pick a day"]);
  setModalProps({ attributes: { content: { "aria-label": "Your days" } } });
  flush();
  expect(names()).toEqual(["Your days"]);
});

test("an input that changes its controller tells the new one its value and whether it is disabled", async () => {
  const controllers = [createDatePickerInput(), createDatePickerInput()];
  const [at, setAt] = createSignal(0);
  const [disabled, setDisabled] = createSignal(false);
  using shown = mounted(() => (
    <DatePickerInput
      label="Visit"
      controller={controllers[at()]}
      defaultValue="2026-03-14"
      disabled={disabled()}
    />
  ));
  setAt(1);
  setDisabled(true);
  flush();
  controllers[1].openDropdown();
  flush();
  expect(controllers[1].isDropdownOpened()).toBe(false);
  setDisabled(false);
  flush();
  controllers[1].openDropdown();
  flush();
  await expect.poll(shown.dropdown).not.toBeNull();
  expect(controllers[1].getDate()).toBe("2026-03-14");
});

test("an opening goes to the first level within the limits, and tells no level beyond them", async () => {
  const told: string[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      label="Visit"
      defaultLevel="decade"
      maxLevel="year"
      defaultDate="2026-03-14"
      onLevelChange={(level) => told.push(level)}
    />
  ));
  await shown.open();
  await shown.pick("Apr");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  await shown.open();
  expect(told).toEqual(["month", "year"]);
});

test("an input of no first level opens at the lowest one it allows, and tells that level", async () => {
  const told: string[] = [];
  using shown = mounted(() => (
    <DatePickerInput
      label="Visit"
      minLevel="year"
      defaultDate="2026-03-14"
      onLevelChange={(level) => told.push(level)}
    />
  ));
  await shown.open();
  await shown.pick("2026");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  await shown.open();
  expect(told).toEqual(["decade", "year"]);
});

test("a calendar of the full width stays within the window", async () => {
  const sheets = ["../dist/styles.css", "../../dates/dist/styles.css"].map((path) => {
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL(path, import.meta.url).href;
    return sheet;
  });
  const loaded = sheets.map((sheet) => new Promise((resolve) => (sheet.onload = resolve)));
  document.head.append(...sheets);
  await Promise.all(loaded);
  using shown = mounted(() => (
    <OsechiProvider>
      <DatePickerInput label="Visit" fullWidth />
    </OsechiProvider>
  ));
  await shown.open();
  expect(found(shown.dropdown()).getBoundingClientRect().width).toBeLessThanOrEqual(innerWidth);
  for (const sheet of sheets) sheet.remove();
});

test("the clear button empties the input without opening it", async () => {
  using shown = mounted(() => (
    <DatePickerInput
      clearable
      clearButtonProps={{ "aria-label": "Clear" }}
      defaultValue="2026-03-14"
      placeholder="Pick a day"
    />
  ));
  await userEvent.click(found(shown.host.querySelector('[aria-label="Clear"]')));
  expect(shown.input().textContent).toBe("Pick a day");
  expect(shown.dropdown()).toBeNull();
  expect(shown.host.querySelector('[aria-label="Clear"]')).toBeNull();
});

test("a key that picks gives focus back to the input, and a disabled input opens nothing", async () => {
  const [disabled, setDisabled] = createSignal(false);
  using shown = mounted(() => <DatePickerInput defaultValue="2026-03-14" disabled={disabled()} />);
  shown.input().focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => shown.dropdown()?.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{ArrowRight}{Enter}");
  await shown.closed();
  expect(shown.input().textContent).toBe("March 15, 2026");
  expect(document.activeElement).toBe(shown.input());
  setDisabled(true);
  flush();
  shown.input().click();
  flush();
  expect(shown.dropdown()).toBeNull();
});

test("a controller opens and closes the dropdown on the page of the value", async () => {
  const controller = createDatePickerInput({ defaultDate: "2020-01-01" });
  using shown = mounted(() => (
    <DatePickerInput controller={controller} defaultValue="2026-03-14" />
  ));
  controller.openDropdown();
  flush();
  await expect.poll(shown.dropdown).not.toBeNull();
  expect(controller.getDate()).toBe("2026-03-14");
  controller.nextMonth();
  controller.closeDropdown();
  flush();
  await shown.closed();
  controller.openDropdown();
  flush();
  expect(controller.getDate()).toBe("2026-03-14");
});

test("each input opens the periods that it picks, and shows the picked one in its own words", async () => {
  using shown = mounted(() => (
    <>
      <WeekPickerInput defaultValue="2026-03-11" />
      <MonthPickerInput defaultValue="2026-03-11" />
      <QuarterPickerInput defaultValue="2026-03-11" />
      <YearPickerInput defaultValue="2026-03-11" />
    </>
  ));
  const inputs = [...shown.host.querySelectorAll<HTMLButtonElement>("[data-dates-input]")];
  const texts = () => inputs.map((each) => each.textContent);
  expect(texts()).toEqual(["Mar 9, 2026 – Mar 15, 2026", "March 2026", "Q1 2026", "2026"]);
  const presses = ["18 March 2026", "Apr", "Q3", "2028"];
  for (const [at, press] of presses.entries()) {
    await userEvent.click(inputs[at]);
    await expect.poll(shown.dropdown).not.toBeNull();
    await shown.pick(press);
    await shown.closed();
  }
  expect(texts()).toEqual(["Mar 16, 2026 – Mar 22, 2026", "April 2026", "Q3 2026", "2028"]);
});

test.for(["the input", "the app"])(
  "the app hears of the pick before the calendar closes, when %s holds the value",
  async (holder) => {
    const told: string[] = [];
    const [value, setValue] = createSignal<string | null>(null);
    using page = mounted(() => (
      <DatePickerInput
        aria-label="Visit"
        defaultDate="2026-04-01"
        popoverProps={{
          transitionProps: { duration: 0 },
          onChange: (opened) => told.push(opened ? "open" : "close"),
          onClose: () => told.push("closed popover"),
        }}
        value={holder === "the app" ? value() : undefined}
        onChange={(date) => {
          told.push(String(date));
          setValue(date);
        }}
        onDropdownClose={() => told.push("closed")}
      />
    ));
    await page.open();
    await page.pick("10 April 2026");
    await page.closed();
    expect(told.slice(0, 2)).toEqual(["open", "2026-04-10"]);
    expect(told.slice(2).sort()).toEqual(["close", "closed", "closed popover"]);
  },
);

test.for(["the input", "the app"])(
  "a pick that takes the input off the page still closes the calendar, when %s holds it",
  async (holder) => {
    const told: boolean[] = [];
    const tell = (opened: boolean) => told.push(opened);
    const controller = createRoot(() =>
      createDatePickerInput({ defaultDate: "2026-04-01", onDropdownOpenedChange: tell }),
    );
    const [row, setRow] = createSignal<{ readonly held: typeof controller } | null>({
      held: controller,
    });
    using page = mounted(() => (
      <Show when={row()}>
        {(shown) => (
          <DatePickerInput
            aria-label="Visit"
            controller={holder === "the app" ? shown().held : undefined}
            defaultDate="2026-04-01"
            popoverProps={{ transitionProps: { duration: 0 }, onChange: tell }}
            onChange={() => setRow(null)}
          />
        )}
      </Show>
    ));
    await page.open();
    await page.pick("10 April 2026");
    await expect.poll(() => page.host.textContent).toBe("");
    expect(told).toEqual([true, false]);
  },
);

test.for(["the input", "the app"])(
  "a preset whose page takes the input off the page is still told, when %s holds the page",
  async (holder) => {
    const told: unknown[] = [];
    const remove = () => setRow(null);
    const controller = createRoot(() =>
      createDatePickerInput({ defaultDate: "2026-04-01", onDateChange: remove }),
    );
    const [row, setRow] = createSignal<{ readonly held: typeof controller } | null>({
      held: controller,
    });
    using page = mounted(() => (
      <Show when={row()}>
        {(shown) => (
          <DatePickerInput
            aria-label="Visit"
            controller={holder === "the app" ? shown().held : undefined}
            defaultDate="2026-04-01"
            popoverProps={{ transitionProps: { duration: 0 } }}
            presets={[{ label: "In June", value: "2026-06-10" }]}
            onChange={(date) => told.push(date)}
            onDateChange={remove}
          />
        )}
      </Show>
    ));
    await page.open();
    await page.pick("In June");
    await expect.poll(() => page.host.textContent).toBe("");
    expect(told).toEqual(["2026-06-10"]);
  },
);

test("a pick that swaps the controller closes the calendar of the one that was open", async () => {
  const held = () => createRoot(() => createDatePickerInput({ defaultDate: "2026-04-01" }));
  const [first, second] = [held(), held()];
  const [controller, setController] = createSignal<{ readonly now: typeof first }>({ now: first });
  using page = mounted(() => (
    <DatePickerInput
      aria-label="Visit"
      controller={controller().now}
      popoverProps={{ transitionProps: { duration: 0 } }}
      onChange={() => setController({ now: second })}
    />
  ));
  await page.open();
  await page.pick("10 April 2026");
  await page.closed();
  expect(first.isDropdownOpened()).toBe(false);
});

test("a clear that takes the input off the page still calls the handler of the clear button", async () => {
  const told: string[] = [];
  const [row, setRow] = createSignal<{ readonly name: string } | null>({ name: "Visit" });
  using page = mounted(() => (
    <Show when={row()}>
      {(current) => (
        <DatePickerInput
          aria-label="Visit"
          clearable
          clearButtonProps={{
            "aria-label": `Clear ${current().name}`,
            onClick: () => told.push("pressed"),
          }}
          defaultValue="2026-04-01"
          onChange={() => {
            told.push("emptied");
            setRow(null);
          }}
        />
      )}
    </Show>
  ));
  await userEvent.click(found(page.host.querySelector<HTMLElement>('[aria-label="Clear Visit"]')));
  await expect.poll(() => page.host.textContent).toBe("");
  expect(told).toEqual(["emptied", "pressed"]);
});
