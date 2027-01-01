import type { createComponent } from "@solidjs/web";
import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { NativeSelect } = (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

const cities = [
  { value: "tyo", label: "Tokyo" },
  { value: "osa", label: "Osaka" },
  { value: "cts", label: "Sapporo", disabled: true },
];

async function mount(view: () => ReturnType<typeof createComponent>) {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const told: { reason: unknown; source: unknown; value: unknown }[] = [];
  const stopHearing = agent.subscribe(({ reason, source, value }) =>
    told.push({ reason, source, value }),
  );
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    stopHearing();
    dispose();
    host.remove();
  });
  const drawn = () => host.querySelector("select");
  await expect.poll(drawn).not.toBeNull();
  const select = drawn();
  if (select === null) throw new Error("No select was drawn.");
  return {
    agent,
    told,
    select,
    host,
    seen: () => agent.snapshot().find((entry) => entry.offPage !== true),
    choose: (...args: unknown[]) =>
      agent.act({ steps: [{ ref: "City", action: "setValue", args }] }),
  };
}

test("an agent reads the options of a NativeSelect and chooses one by its value or by its label", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <NativeSelect
      label="City"
      data={cities}
      onInput={(event) => heard.push(`input ${event.currentTarget.value}`)}
      onChange={(event) => heard.push(`change ${event.currentTarget.value}`)}
    />
  ));
  expect(probe.seen()).toMatchObject({
    component: "native-select",
    label: "City",
    value: "tyo",
    actions: ["setValue"],
    items: [
      { value: "tyo", label: "Tokyo" },
      { value: "osa", label: "Osaka" },
      { value: "cts", label: "Sapporo" },
    ],
  });

  expect((await probe.choose("osa")).ok).toBe(true);
  expect([probe.select.value, probe.seen()?.value]).toEqual(["osa", "osa"]);
  expect(heard).toEqual(["input osa", "change osa"]);

  expect((await probe.choose("Tokyo")).ok).toBe(true);
  expect([probe.select.value, probe.seen()?.value]).toEqual(["tyo", "tyo"]);
});

test("an agent cannot choose an option that is disabled or absent, nor any of a disabled NativeSelect", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const probe = await mount(() => (
    <NativeSelect label="City" data={cities} disabled={disabled()} />
  ));
  expect((await probe.choose("cts")).ok).toBe(false);
  expect((await probe.choose("nowhere")).ok).toBe(false);
  setDisabled(true);
  flush();
  expect((await probe.choose("osa")).ok).toBe(false);
  expect([probe.select.value, probe.seen()?.value]).toEqual(["tyo", "tyo"]);
});

test("an agent cannot choose an option of a disabled group", async () => {
  const probe = await mount(() => (
    <NativeSelect label="City">
      <option value="tyo">Tokyo</option>
      <optgroup label="Closed" disabled>
        <option value="osa">Osaka</option>
      </optgroup>
    </NativeSelect>
  ));
  expect((await probe.choose("osa")).ok).toBe(false);
  expect(probe.select.value).toBe("tyo");
});

test("an agent gives a NativeSelect with multiple the whole list of its values", async () => {
  const probe = await mount(() => (
    <NativeSelect label="City" data={cities} multiple defaultValue={["tyo"]} />
  ));
  expect(probe.seen()?.value).toEqual(["tyo"]);
  expect((await probe.choose(["tyo", "osa"])).ok).toBe(true);
  expect([...probe.select.selectedOptions].map(({ value }) => value)).toEqual(["tyo", "osa"]);
  expect(probe.seen()?.value).toEqual(["tyo", "osa"]);
  expect((await probe.choose([])).ok).toBe(true);
  expect([probe.select.selectedOptions.length, probe.seen()?.value]).toEqual([0, []]);
});

test("the agent sees the choice of the app: one it writes, one it takes and one it refuses", async () => {
  const [city, setCity] = createSignal("tyo");
  const [takes, setTakes] = createSignal(true);
  const probe = await mount(() => (
    <NativeSelect
      label="City"
      data={cities}
      value={city()}
      onChange={(event) => {
        if (takes()) setCity(event.currentTarget.value);
      }}
    />
  ));
  setCity("osa");
  flush();
  await expect.poll(() => probe.seen()?.value, { message: "written by the app" }).toBe("osa");

  await probe.choose("tyo");
  expect([city(), probe.select.value, probe.seen()?.value], "taken").toEqual(["tyo", "tyo", "tyo"]);

  setTakes(false);
  flush();
  await probe.choose("osa");
  await expect.poll(() => probe.select.value, { message: "refused" }).toBe("tyo");
  await expect
    .poll(() => probe.seen()?.value, { message: "refused, as the agent sees it" })
    .toBe("tyo");
  expect(city()).toBe("tyo");
});

test("the agent sees the choice of a person, new options and a reset of the form", async () => {
  const [data, setData] = createSignal(cities);
  const probe = await mount(() => (
    <form>
      <NativeSelect label="City" data={data()} defaultValue="osa" />
    </form>
  ));
  expect(probe.seen()?.value, "at the start").toBe("osa");
  probe.select.value = "tyo";
  probe.select.dispatchEvent(new Event("change", { bubbles: true }));
  expect(probe.seen()?.value, "chosen by a person").toBe("tyo");
  await new Promise((resolve) => setTimeout(resolve));

  probe.host.querySelector("form")?.reset();
  await expect.poll(() => probe.seen()?.value, { message: "after the reset" }).toBe("osa");

  setData([{ value: "fuk", label: "Fukuoka" }]);
  flush();
  await expect.poll(() => probe.seen()?.value, { message: "after new options" }).toBe("fuk");
  expect(probe.seen()?.items).toEqual([{ value: "fuk", label: "Fukuoka" }]);
});

test("the agent sees a first choice that comes after the page has waited for it", async () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  const Waits = () => {
    const first = createMemo(() => promise);
    return <NativeSelect label="City" data={cities} defaultValue={first()} />;
  };
  const mounted = mount(() => (
    <Loading fallback="Wait">
      <Waits />
    </Loading>
  ));
  resolve("osa");
  const probe = await mounted;
  await expect.poll(() => probe.seen()?.value).toBe("osa");
});

const years = ["2023", "2024", "2025"];

test("an agent chooses by a number as by its text, alone and in a list", async () => {
  const one = await mount(() => <NativeSelect label="City" data={years} />);
  expect((await one.choose(2024)).ok).toBe(true);
  expect([one.select.value, one.seen()?.value]).toEqual(["2024", "2024"]);
  open.pop()?.();

  const some = await mount(() => (
    <NativeSelect label="City" data={years} multiple defaultValue={["2025"]} />
  ));
  expect((await some.choose([2023, 2024])).ok).toBe(true);
  expect([...some.select.selectedOptions].map(({ value }) => value)).toEqual(["2023", "2024"]);
});

for (const multiple of [false, true])
  test(`an agent that asks for no option at all changes nothing of a NativeSelect ${multiple ? "with" : "without"} multiple`, async () => {
    const heard: string[] = [];
    const probe = await mount(() => (
      <NativeSelect
        label="City"
        data={years}
        multiple={multiple}
        defaultValue={multiple ? ["2023"] : "2023"}
        onChange={(event) => heard.push(event.currentTarget.value)}
      />
    ));
    const before = probe.seen()?.value;
    expect((await probe.choose(null)).ok).toBe(false);
    expect([probe.select.value, probe.seen()?.value]).toEqual(["2023", before]);
    expect(heard).toEqual([]);
  });

test("an agent chooses what it asks for after the app has changed the select in a way that no event tells", async () => {
  const [second, setSecond] = createSignal(false);
  const probe = await mount(() => (
    <NativeSelect label="City">
      <option value="a">A</option>
      <option value="b" selected={second()}>
        B
      </option>
    </NativeSelect>
  ));
  setSecond(true);
  flush();
  expect(probe.select.value).toBe("b");
  expect((await probe.choose("a")).ok).toBe(true);
  expect([probe.select.value, probe.seen()?.value]).toEqual(["a", "a"]);
});

test("a value that the app wrote without an event is not told as a change of the agent", async () => {
  const told: string[] = [];
  const probe = await mount(() => <NativeSelect label="City" data={years} defaultValue="2023" />);
  open.push(
    probe.agent.subscribe((change) => told.push(`${change.source} ${String(change.value)}`)),
  );
  probe.select.value = "2024";
  await probe.choose("2025");
  expect(told).toEqual(["programmatic 2024", "agent 2025"]);
});

test("the agent sees a reset of a form whose app stops the event", async () => {
  const probe = await mount(() => (
    <form onReset={(event) => event.stopPropagation()}>
      <NativeSelect label="City" data={years} defaultValue="2023" />
    </form>
  ));
  await probe.choose("2024");
  probe.host.querySelector("form")?.reset();
  await expect.poll(() => probe.seen()?.value).toBe("2023");
});

test("an agent that asks for the shown list in another order, or for a value twice, changes nothing and is told that it holds", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <NativeSelect
      label="City"
      data={years}
      multiple
      defaultValue={["2023", "2024"]}
      onChange={() => heard.push("change")}
    />
  ));
  expect((await probe.choose(["2024", "2023"])).ok).toBe(true);
  expect((await probe.choose(["2023", "2024", "2024"])).ok).toBe(true);
  expect(heard).toEqual([]);
  expect([...probe.select.selectedOptions].map(({ value }) => value)).toEqual(["2023", "2024"]);
});

test("an agent does not see a NativeSelect outside AgentFields", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(
    () => (
      <>
        <NativeSelect label="Outside" data={cities} />
        <AgentFields>
          <NativeSelect label="Inside" data={cities} />
        </AgentFields>
      </>
    ),
    host,
  );
  open.push(() => {
    dispose();
    host.remove();
  });
  const labels = () =>
    agent.snapshot().flatMap((entry) => (entry.offPage === true ? [] : [entry.label]));
  await expect.poll(labels).toEqual(["Inside"]);
});

const chosenByAPerson = (select: HTMLSelectElement, ...values: string[]) => {
  for (const option of select.options) option.selected = values.includes(option.value);
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

test("each change of a choice is told once, with what made it: a person, an agent or a reset", async () => {
  const probe = await mount(() => (
    <form>
      <NativeSelect label="City" data={["", ...years]} />
    </form>
  ));
  const form = probe.host.querySelector("form");
  await atRest();
  expect(probe.told, "at the start").toEqual([]);
  chosenByAPerson(probe.select, "2024");
  chosenByAPerson(probe.select, "2024");
  await probe.choose("2025");
  form?.reset();
  await expect.poll(() => probe.seen()?.value).toBe("");
  expect(probe.told).toEqual([
    { reason: "input-change", source: "programmatic", value: "2024" },
    { reason: "imperative", source: "agent", value: "2025" },
    { reason: "reset", source: "programmatic", value: "" },
  ]);
});

test("an agent that asks for the shown choice is told that it holds, and the app hears no change", async () => {
  const heard = vi.fn();
  const probe = await mount(() => <NativeSelect label="City" data={years} onChange={heard} />);
  const { ok, steps } = await probe.choose("2023");
  expect(ok).toBe(true);
  expect(heard).not.toHaveBeenCalled();
  expect(JSON.stringify(steps)).toContain("already");
});

test("an agent chooses among values that hold each other's text or have the same letters", async () => {
  const probe = await mount(() => <NativeSelect label="City" data={["10", "1", "01"]} />);
  chosenByAPerson(probe.select, "01");
  expect(probe.seen()?.value).toBe("01");
  for (const value of ["10", "01", "1"]) {
    expect((await probe.choose(value)).ok).toBe(true);
    expect([probe.select.value, probe.seen()?.value]).toEqual([value, value]);
  }
  chosenByAPerson(probe.select, "10");
  chosenByAPerson(probe.select, "01");
  expect(probe.seen()?.value).toBe("01");
});

test("the page around a NativeSelect hears the choice of an agent, and outside a shadow root only its input", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <form
      onInput={() => heard.push("input in the form")}
      onChange={() => heard.push("change in the form")}
    >
      <NativeSelect label="City" data={years} />
    </form>
  ));
  await probe.choose("2024");
  expect(heard).toEqual(["input in the form", "change in the form"]);

  const outside: string[] = [];
  const shadowed = document.createElement("div");
  for (const type of ["input", "change"]) {
    shadowed.addEventListener(type, () => outside.push(type));
  }
  document.body.append(shadowed);
  open.push(() => shadowed.remove());
  shadowed.attachShadow({ mode: "open" }).append(...probe.host.childNodes);
  expect((await probe.choose("2025")).ok).toBe(true);
  expect(outside).toEqual(["input"]);
});

test("the agent sees what a NativeSelect shows that is drawn again", async () => {
  const [order, setOrder] = createSignal<("label" | "input")[]>(["label", "input"]);
  const probe = await mount(() => (
    <NativeSelect label="City" data={years} inputWrapperOrder={order()} />
  ));
  await probe.choose("2025");
  setOrder(["label"]);
  flush();
  expect(probe.host.querySelector("select")).toBeNull();
  setOrder(["label", "input"]);
  flush();
  await expect.poll(() => probe.seen()?.value).toBe(probe.host.querySelector("select")?.value);
});

test("the agent sees an empty list of a NativeSelect with multiple, and is not told of an order it asked for", async () => {
  const probe = await mount(() => <NativeSelect label="City" data={years} multiple />);
  await expect.poll(() => probe.seen()?.value).toEqual([]);
  await probe.choose(["2025", "2023"]);
  chosenByAPerson(probe.select, "2023", "2025");
  expect(probe.told.filter(({ value }) => String(value) !== "")).toEqual([
    { reason: "imperative", source: "agent", value: ["2025", "2023"] },
  ]);
  chosenByAPerson(probe.select, "2023");
  expect(probe.seen()?.value).toEqual(["2023"]);
});

test("the agent sees one value instead of a list once multiple is off", async () => {
  const [multiple, setMultiple] = createSignal(true);
  const probe = await mount(() => (
    <NativeSelect label="City" data={["a", "b"]} multiple={multiple()} />
  ));
  chosenByAPerson(probe.select, "a");
  expect(probe.seen()?.value).toEqual(["a"]);
  setMultiple(false);
  flush();
  chosenByAPerson(probe.select, "a");
  expect(probe.seen()?.value).toBe("a");
});

test("a NativeSelect that leaves the page hears no more resets of it", async () => {
  const added = vi.spyOn(document, "addEventListener");
  const removed = vi.spyOn(document, "removeEventListener");
  onTestFinished(() => void vi.restoreAllMocks());
  const resets = (calls: readonly (readonly unknown[])[]) =>
    calls.filter(([type]) => type === "reset").map(([, listener, options]) => [listener, options]);
  await mount(() => <NativeSelect label="City" data={years} />);
  expect(resets(added.mock.calls)).not.toEqual([]);
  open.pop()?.();
  const stopped = resets(removed.mock.calls);
  for (const listener of resets(added.mock.calls)) expect(stopped).toContainEqual(listener);
});
