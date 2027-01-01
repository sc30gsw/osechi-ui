import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createRoot, createSignal, flush, Show } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { createDateInput, createTheme, DateInput, Modal, OsechiProvider } =
  await builtLibraries<LibraryExports>();

const sheets = ["../dist/styles.css", "../../dates/dist/styles.css"].map((path) => {
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = new URL(path, import.meta.url).href;
  return sheet;
});

beforeAll(() =>
  Promise.all(
    sheets.map(
      (sheet) =>
        new Promise<void>((resolve, reject) => {
          sheet.addEventListener("load", () => resolve());
          sheet.addEventListener("error", () => reject(new Error(`no ${sheet.href}`)));
          document.head.append(sheet);
        }),
    ),
  ),
);

afterAll(() => {
  for (const sheet of sheets) sheet.remove();
});

function found<T>(thing: T | null | undefined): T {
  if (thing === null || thing === undefined) throw new Error("the page does not hold it");
  return thing;
}

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  flush();
  const input = () => found(host.querySelector<HTMLInputElement>("[data-dates-input]"));
  const dropdown = () =>
    document.querySelector<HTMLElement>("[data-dates-dropdown]:not([hidden], [data-closed])");
  const button = (name: string) =>
    found(
      [...document.querySelectorAll<HTMLButtonElement>("[data-dates-dropdown] button")].find(
        (each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
      ),
    );
  return {
    host,
    input,
    dropdown,
    button,
    level: () => dropdown()?.querySelector("[data-level-control]")?.textContent,
    sent: () => host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
    open: async () => {
      await userEvent.click(input());
      await expect.poll(dropdown).not.toBeNull();
    },
    write: (text: string) => userEvent.fill(input(), text),
    closed: () => expect.poll(dropdown).toBeNull(),
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test("focus opens the calendar on the month of the value, and leaving closes it", async () => {
  using shown = mounted(() => (
    <>
      <button type="button">Before</button>
      <DateInput label="Visit" defaultValue="2026-03-14" />
    </>
  ));
  expect(shown.input().value).toBe("March 14, 2026");
  await userEvent.tab();
  await userEvent.tab();
  await expect.poll(shown.level).toBe("March 2026");
  await userEvent.click(shown.input());
  expect(shown.dropdown()).not.toBeNull();
  await userEvent.click(found(shown.host.querySelector<HTMLElement>(":scope > button")));
  await shown.closed();
});

test("a typed date is told and its month shown, a text without one asks for nothing, and leaving writes the value again", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DateInput label="Visit" name="visit" onChange={(date) => told.push(date)} />
  ));
  await shown.open();
  await shown.write("April 2, 2026");
  expect(told).toEqual(["2026-04-02"]);
  await expect.poll(shown.level).toBe("April 2026");
  await shown.write("soon");
  expect(told).toEqual(["2026-04-02"]);
  expect(shown.input().value).toBe("soon");
  await userEvent.tab();
  await expect.poll(() => shown.input().value).toBe("April 2, 2026");
  expect(shown.sent()).toBe("2026-04-02");
  await shown.closed();
});

test("a pressed day is written, closes the calendar and leaves the focus in the input", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DateInput label="Visit" defaultValue="2026-03-14" onChange={(date) => told.push(date)} />
  ));
  await shown.open();
  await shown.write("soon");
  const outOfTabOrder = [...found(shown.dropdown()).querySelectorAll("button")];
  expect(outOfTabOrder.every((button) => button.tabIndex === -1)).toBe(true);
  await userEvent.click(shown.button("Next"));
  expect(document.activeElement).toBe(shown.input());
  await userEvent.click(shown.button("20 April 2026"));
  await shown.closed();
  expect(document.activeElement).toBe(shown.input());
  expect(shown.input().value).toBe("April 20, 2026");
  expect(told).toEqual(["2026-04-20"]);
});

test("with withTime a picked day is told and sent with its time, midnight", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DateInput
      label="Visit"
      name="visit"
      withTime
      valueFormat="YYYY-MM-DD HH:mm"
      defaultValue="2026-03-14 09:30:00"
      onChange={(value) => told.push(value)}
    />
  ));
  await shown.open();
  await userEvent.click(shown.button("20 March 2026"));
  await shown.closed();
  expect(told).toEqual(["2026-03-20 00:00:00"]);
  expect(shown.input().value).toBe("2026-03-20 00:00");
  expect(shown.sent()).toBe("2026-03-20 00:00:00");
});

test("only an input that can be empty is emptied by its text, by the picked day and by its button", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DateInput
      label="Visit"
      clearable
      clearButtonProps={{ "aria-label": "Clear" }}
      defaultValue="2026-03-14"
      onChange={(date) => told.push(date)}
    />
  ));
  const clear = () => shown.host.querySelector<HTMLElement>('[aria-label="Clear"]');
  await shown.open();
  await shown.write("");
  expect(told).toEqual([null]);
  await expect.poll(clear).toBeNull();
  await shown.write("2026-03-20");
  await userEvent.click(shown.button("20 March 2026"));
  expect(told.at(-1)).toBeNull();
  await shown.closed();
  expect(shown.input().value).toBe("");
  await shown.write("2026-03-21");
  await userEvent.click(found(clear()));
  expect(told.at(-1)).toBeNull();
  expect(shown.input().value).toBe("");

  told.length = 0;
  using kept = mounted(() => (
    <DateInput label="Stay" defaultValue="2026-03-14" onChange={(date) => told.push(date)} />
  ));
  await userEvent.fill(kept.input(), "");
  expect(told).toEqual([]);
  await userEvent.tab();
  await expect.poll(() => kept.input().value).toBe("March 14, 2026");
});

test("a held value changes only from outside, and a value from elsewhere replaces the text", async () => {
  const told: unknown[] = [];
  const [date, setDate] = createSignal<string | null>("2026-03-14");
  using shown = mounted(() => (
    <DateInput
      label="Visit"
      value={date()}
      fixOnBlur={false}
      onChange={(next) => told.push(next)}
    />
  ));
  await shown.open();
  await shown.write("May 1, 2026");
  expect(told).toEqual(["2026-05-01"]);
  expect(shown.input().value).toBe("May 1, 2026");
  setDate("2025-12-24");
  flush();
  expect(shown.input().value).toBe("December 24, 2025");
  await expect.poll(shown.level).toBe("December 2025");
  setDate(null);
  flush();
  expect(shown.input().value).toBe("");
});

test("the page the user turned to stays while the app gives the same date again", async () => {
  const [form, setForm] = createSignal({ day: "2026-03-14", note: "" });
  using shown = mounted(() => <DateInput label="Visit" value={form().day} />);
  await shown.open();
  await userEvent.click(shown.button("Next"));
  await expect.poll(shown.level).toBe("April 2026");
  setForm({ day: "2026-03-14", note: "Saved" });
  flush();
  await new Promise(requestAnimationFrame);
  expect(shown.level()).toBe("April 2026");
});

test("Escape closes the calendar and keeps the text, and a text typed after it opens it again", async () => {
  using shown = mounted(() => <DateInput label="Visit" defaultDate="2026-03-01" />);
  await shown.open();
  await shown.write("mar");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  expect(shown.input().value).toBe("mar");
  await userEvent.keyboard("x");
  await expect.poll(shown.dropdown).not.toBeNull();
});

test("the calendar opens again on the page the user left, at the days", async () => {
  using shown = mounted(() => <DateInput label="Visit" defaultValue="2026-03-14" />);
  await shown.open();
  await userEvent.click(shown.button("Next"));
  await expect.poll(shown.level).toBe("April 2026");
  await userEvent.click(found(shown.dropdown()?.querySelector("[data-level-control]")));
  await expect.poll(shown.level).toBe("2026");
  await userEvent.keyboard("{Escape}");
  await shown.closed();
  await shown.open();
  expect(shown.level()).toBe("April 2026");
});

test("a controller opens the calendar at the value and hears what the input does", async () => {
  const heard: boolean[] = [];
  const controller = createDateInput({ onDropdownOpenedChange: (opened) => heard.push(opened) });
  using shown = mounted(() => (
    <DateInput label="Visit" controller={controller} defaultValue="2024-06-15" />
  ));
  controller.openDropdown();
  flush();
  await expect.poll(shown.level).toBe("June 2024");
  await userEvent.click(shown.button("20 June 2024"));
  await shown.closed();
  expect(heard).toEqual([true, false]);
  expect(shown.input().value).toBe("June 20, 2024");
});

test("a disabled and a read-only input open nothing", async () => {
  using shown = mounted(() => <DateInput label="Visit" readOnly defaultValue="2026-03-14" />);
  await userEvent.click(shown.input());
  expect(shown.dropdown()).toBeNull();
  using off = mounted(() => <DateInput label="Visit" disabled defaultValue="2026-03-14" />);
  off.input().focus();
  expect(off.dropdown()).toBeNull();
});

test("the level select of the header takes the focus without closing the calendar", async () => {
  using shown = mounted(() => (
    <>
      <button type="button">Before</button>
      <DateInput label="Visit" defaultValue="2026-03-14" withNativeLevelSelect />
    </>
  ));
  await shown.open();
  const select = found(shown.dropdown()?.querySelector("select"));
  select.focus();
  await userEvent.selectOptions(select, select.options[4]);
  expect(shown.dropdown()).not.toBeNull();
  await userEvent.click(found(shown.host.querySelector<HTMLElement>(":scope > button")));
  await shown.closed();
});

test("a preset is written with its date, and the box around the presets has its own class", async () => {
  using shown = mounted(() => (
    <DateInput
      label="Visit"
      classes={{ presetsRoot: "mine" }}
      attributes={{ presetsRoot: { "data-mine": "given" } }}
      presets={[{ value: "2026-07-01", label: "Summer" }]}
    />
  ));
  await shown.open();
  expect(
    found(shown.dropdown()).querySelector(".osechi-DateInput-presetsRoot.mine[data-mine=given]"),
  ).not.toBeNull();
  await userEvent.click(shown.button("Summer"));
  await shown.closed();
  expect(shown.input().value).toBe("July 1, 2026");
});

test("with withTime, a preset gives its own time, one with no time starts the day, and one that is no date empties the input", async () => {
  const told: unknown[] = [];
  using shown = mounted(() => (
    <DateInput
      aria-label="Visit"
      withTime
      valueFormat="YYYY-MM-DD HH:mm"
      defaultValue="2024-01-15 09:00:00"
      presets={[
        { value: "2027-02-03 14:15:45", label: "Appointment" },
        { value: "2026-07-01", label: "Summer" },
        { value: "soon", label: "No date" },
      ]}
      onChange={(value) => told.push(value)}
    />
  ));
  for (const name of ["Appointment", "Summer", "No date"]) {
    await userEvent.click(shown.input());
    await expect.poll(shown.dropdown).not.toBeNull();
    await userEvent.click(shown.button(name));
    await expect.poll(shown.dropdown).toBeNull();
  }
  expect(told).toEqual(["2027-02-03 14:15:45", "2026-07-01 00:00:00", null]);
  expect(shown.input().value).toBe("");
});

test("the presets are one tab stop, where the days and the arrows are none", async () => {
  using shown = mounted(() => (
    <DateInput
      label="Visit"
      presets={[
        { value: "2026-07-01", label: "Summer" },
        { value: "2026-12-01", label: "Winter" },
      ]}
    />
  ));
  await shown.open();
  const stops = [...found(shown.dropdown()).querySelectorAll<HTMLButtonElement>("button")]
    .filter((button) => button.tabIndex === 0)
    .map((button) => button.textContent);
  expect(stops).toEqual(["Summer"]);
});

test("in a Modal, the Escape that closes the calendar leaves the Modal open, and the next one closes it", async () => {
  const asked: string[] = [];
  using page = mounted(() => (
    <Modal
      opened
      onClose={() => asked.push("close")}
      withinPortal={false}
      transitionProps={{ duration: 0 }}
    >
      <DateInput aria-label="Visit" />
    </Modal>
  ));
  await userEvent.click(page.input());
  await expect.poll(page.dropdown).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(page.dropdown).toBeNull();
  expect(asked).toEqual([]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => asked).toEqual(["close"]);
});

test.for(["the input", "the app"])(
  "a preset whose page takes the input off the page is still told, when %s holds the page",
  async (holder) => {
    const told: unknown[] = [];
    const remove = () => setRow(null);
    const controller = createRoot(() =>
      createDateInput({ defaultDate: "2026-04-01", onDateChange: remove }),
    );
    const [row, setRow] = createSignal<{ readonly held: typeof controller } | null>({
      held: controller,
    });
    using shown = mounted(() => (
      <Show when={row()}>
        {(current) => (
          <DateInput
            aria-label="Visit"
            controller={holder === "the app" ? current().held : undefined}
            defaultDate="2026-04-01"
            popoverProps={{ transitionProps: { duration: 0 } }}
            presets={[{ label: "In June", value: "2026-06-10" }]}
            onChange={(date) => told.push(date)}
            onDateChange={remove}
          />
        )}
      </Show>
    ));
    await shown.open();
    await userEvent.click(shown.button("In June"));
    await expect.poll(() => shown.host.textContent).toBe("");
    expect(told).toEqual(["2026-06-10"]);
  },
);

test("a clear that takes the input off the page still calls the handler of the clear button", async () => {
  const told: string[] = [];
  const [row, setRow] = createSignal<{ readonly name: string } | null>({ name: "Visit" });
  using shown = mounted(() => (
    <Show when={row()}>
      {(current) => (
        <DateInput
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
  await userEvent.click(found(shown.host.querySelector<HTMLElement>('[aria-label="Clear Visit"]')));
  await expect.poll(() => shown.host.textContent).toBe("");
  expect(told).toEqual(["emptied", "pressed"]);
});

test("a theme that styles the box around the presets by a function reaches it", async () => {
  const themed = "DateInput";
  const theme = createTheme({
    components: {
      [themed]: DateInput.extend({
        classes: () => ({ presetsRoot: "themed" }),
      }),
    },
  });
  using shown = mounted(() => (
    <OsechiProvider theme={theme}>
      <DateInput label="Visit" presets={[{ value: "2026-07-01", label: "Summer" }]} />
    </OsechiProvider>
  ));
  await shown.open();
  expect(
    found(shown.dropdown()).querySelector(".osechi-DateInput-presetsRoot.themed"),
  ).not.toBeNull();
});
