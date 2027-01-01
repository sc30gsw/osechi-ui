import { type createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { Checkbox, NativeSelect, Radio, Switch } =
  (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

async function mount(view: () => ReturnType<typeof createComponent>) {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  await expect.poll(() => host.childElementCount).toBeGreaterThan(0);
  await inTheNextTask();
  const act = async (ref: string, action: string, value: unknown) => {
    const { ok } = await agent.act({ steps: [{ ref, action, args: [value] }] });
    await inTheNextTask();
    return ok;
  };
  const entries = () => agent.snapshot().flatMap((each) => (each.offPage === true ? [] : [each]));
  return {
    agent,
    host,
    entries,
    seen: (label: string) => entries().find((each) => each.label === label),
    check: (label: string, checked: unknown) => act(label, "setChecked", checked),
    choose: (label: string, value: unknown) => act(label, "setValue", value),
  };
}

const kinds = {
  checkbox: Checkbox,
  switch: Switch,
} as const;

for (const component of ["checkbox", "switch"] as const) {
  const Control = kinds[component];

  test(`an agent turns a ${component} on and off by its label, and the app hears each once`, async () => {
    const heard: boolean[] = [];
    const probe = await mount(() => (
      <Control label="News" onChange={(event) => heard.push(event.currentTarget.checked)} />
    ));
    expect(probe.seen("News")).toMatchObject({
      component,
      checked: false,
      actions: ["setChecked"],
    });
    expect(await probe.check("News", true)).toBe(true);
    expect(probe.seen("News")).toMatchObject({ checked: true });
    expect(await probe.check("News", true)).toBe(true);
    expect(await probe.check("News", false)).toBe(true);
    expect(probe.host.querySelector("input")?.checked).toBe(false);
    expect(heard).toEqual([true, false]);
  });

  test(`an agent is told that a ${component} the app holds back, or that is off or read-only, did not change`, async () => {
    const [setting, setSetting] = createSignal<object>({ checked: false });
    const probe = await mount(() => <Control label="News" {...setting()} />);
    expect(await probe.check("News", true)).toBe(false);
    expect(probe.seen("News")).toMatchObject({ checked: false });
    for (const off of [{ disabled: true }, { readOnly: true }]) {
      setSetting(off);
      flush();
      expect(await probe.check("News", true), JSON.stringify(off)).toBe(false);
      expect(probe.host.querySelector("input")?.checked, JSON.stringify(off)).toBe(false);
    }
  });

  test(`an agent sees a ${component} that the user, the app or a reset changed`, async () => {
    const [checked, setChecked] = createSignal<boolean>();
    const probe = await mount(() => (
      <form>
        <Control label="Held" checked={checked() ?? false} />
        <Control label="Free" defaultChecked />
      </form>
    ));
    setChecked(true);
    flush();
    await inTheNextTask();
    expect(probe.seen("Held")).toMatchObject({ checked: true });
    expect(probe.seen("Free")).toMatchObject({ checked: true });
    probe.host.querySelectorAll("input")[1]?.click();
    await expect.poll(() => probe.seen("Free")?.checked).toBe(false);
    probe.host.querySelector("form")?.reset();
    await expect.poll(() => probe.seen("Free")?.checked).toBe(true);
  });
}

test("an agent ticks the boxes and the cards of a Checkbox.Group, up to its limit", async () => {
  const heard: (readonly string[])[] = [];
  const probe = await mount(() => (
    <Checkbox.Group maxSelectedValues={2} onChange={(values) => heard.push(values)}>
      <Checkbox value="a" label="Apple" />
      <Checkbox.Card value="b">Banana</Checkbox.Card>
      <Checkbox value="c" label="Cherry" />
    </Checkbox.Group>
  ));
  expect(await probe.check("Apple", true)).toBe(true);
  expect(await probe.check("Banana", true)).toBe(true);
  expect(await probe.check("Cherry", true)).toBe(false);
  expect(heard).toEqual([["a"], ["a", "b"]]);
  expect(probe.seen("Banana")).toMatchObject({ component: "checkbox", checked: true });
});

test("an agent sees a partly checked Checkbox and can turn it on or off", async () => {
  for (const asked of [true, false]) {
    const probe = await mount(() => <Checkbox label={`All ${asked}`} indeterminate />);
    expect(probe.seen(`All ${asked}`)).toMatchObject({ checked: "indeterminate" });
    expect(await probe.check(`All ${asked}`, asked)).toBe(true);
    expect(probe.seen(`All ${asked}`)).toMatchObject({ checked: asked });
  }
});

test("an agent reads the radios and the cards of a Radio.Group as one field, and chooses by value or label", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <Radio.Group label="Plan" defaultValue="free" onChange={(value) => heard.push(value)}>
      <Radio value="free" label="Free" />
      <Radio value="pro" label="Pro" />
      <Radio value="old" label="Old" disabled />
      <Radio.Card value="team">Team</Radio.Card>
    </Radio.Group>
  ));
  expect(probe.entries()).toHaveLength(1);
  expect(probe.seen("Plan")).toMatchObject({
    component: "radio-group",
    value: "free",
    actions: ["setValue"],
    items: [
      { value: "free", label: "Free" },
      { value: "pro", label: "Pro" },
      { value: "old", label: "Old" },
      { value: "team", label: "Team" },
    ],
  });
  expect(await probe.choose("Plan", "pro")).toBe(true);
  expect(probe.seen("Plan")).toMatchObject({ value: "pro" });
  expect(await probe.choose("Plan", "Team")).toBe(true);
  expect(await probe.choose("Plan", "Free")).toBe(true);
  expect(await probe.choose("Plan", "old")).toBe(false);
  expect(await probe.choose("Plan", "none")).toBe(false);
  expect(heard).toEqual(["pro", "team", "free"]);
});

test("an agent cannot choose in a Radio.Group that is off, read-only or that the app holds", async () => {
  const [setting, setSetting] = createSignal<object>({ value: "a" });
  const probe = await mount(() => (
    <Radio.Group label="Plan" {...setting()}>
      <Radio value="a" label="A" />
      <Radio value="b" label="B" />
    </Radio.Group>
  ));
  for (const held of [{}, { disabled: true }, { readOnly: true }]) {
    setSetting({ value: "a", ...held });
    flush();
    expect(await probe.choose("Plan", "b"), JSON.stringify(held)).toBe(false);
    expect(probe.seen("Plan"), JSON.stringify(held)).toMatchObject({ value: "a" });
    expect(probe.host.querySelector<HTMLInputElement>("input:checked")?.value).toBe("a");
  }
});

test("an agent chooses a Radio that stands alone, and sees the one it replaced", async () => {
  const probe = await mount(() => (
    <>
      <Radio name="size" value="s" label="Small" defaultChecked />
      <Radio name="size" value="l" label="Large" />
    </>
  ));
  expect(await probe.check("Large", true)).toBe(true);
  expect(probe.seen("Large")).toMatchObject({ component: "radio", checked: true });
  expect(probe.seen("Small")).toMatchObject({ checked: false });
  expect(await probe.check("Large", false)).toBe(false);
});

test("a card still gives its element to the app's ref", async () => {
  const given: HTMLButtonElement[] = [];
  const keep = (element: HTMLButtonElement) => given.push(element);
  await mount(() => (
    <>
      <Checkbox.Card ref={keep}>News</Checkbox.Card>
      <Radio.Card ref={keep}>Alone</Radio.Card>
      <Radio.Group label="Plan">
        <Radio.Card ref={keep} value="a">
          In a group
        </Radio.Card>
      </Radio.Group>
    </>
  ));
  expect(given.map(({ textContent }) => textContent).toSorted()).toEqual([
    "Alone",
    "In a group",
    "News",
  ]);
});

test("an agent is told that an app takes what it asks for", async () => {
  const [checked, setChecked] = createSignal(false);
  const [plan, setPlan] = createSignal("a");
  const probe = await mount(() => (
    <>
      <Checkbox
        label="News"
        checked={checked()}
        onChange={(event) => setChecked(event.currentTarget.checked)}
      />
      <Radio.Group label="Plan" value={plan()} onChange={(value) => setPlan(value)}>
        <Radio value="a" label="A" />
        <Radio.Card value="b">B</Radio.Card>
      </Radio.Group>
    </>
  ));
  expect(await probe.check("News", true)).toBe(true);
  expect(await probe.choose("Plan", "B")).toBe(true);
  expect(probe.seen("News")).toMatchObject({ checked: true });
  expect(probe.seen("Plan")).toMatchObject({ value: "b" });
});

test("an agent presses a partly checked card once while the app has not answered", async () => {
  for (const asked of [true, false]) {
    const heard: boolean[] = [];
    const probe = await mount(() => (
      <Checkbox.Card indeterminate checked={false} onChange={(next) => heard.push(next)}>
        {`All ${asked}`}
      </Checkbox.Card>
    ));
    expect(await probe.check(`All ${asked}`, asked)).toBe(false);
    expect(heard).toEqual([true]);
  }
});

test("an agent sees a press whose change event the app stops, and one inside a shadow root", async () => {
  const probe = await mount(() => (
    <Checkbox label="Stopped" onChange={(event) => event.stopPropagation()} />
  ));
  probe.host.querySelector("input")?.click();
  await expect.poll(() => probe.seen("Stopped")?.checked).toBe(true);
  const host = document.createElement("div");
  document.body.append(host);
  const root = host.attachShadow({ mode: "open" });
  const dispose = render(
    () => (
      <AgentFields>
        <Switch label="Shadowed" />
      </AgentFields>
    ),
    root,
  );
  open.push(() => {
    dispose();
    host.remove();
  });
  await expect.poll(() => probe.seen("Shadowed")?.checked).toBe(false);
  root.querySelector("input")?.click();
  await expect.poll(() => probe.seen("Shadowed")?.checked).toBe(true);
});

test("an agent sees presses and a reset in a form that waited for its data", async () => {
  let load: (text: string) => void = () => {};
  const loading = new Promise<string>((resolve) => {
    load = resolve;
  });
  const Waits = () => {
    const text = createMemo(() => loading);
    return <p>{text()}</p>;
  };
  const probe = await mount(() => (
    <form>
      <Loading fallback="Wait">
        <Checkbox label="Box" defaultChecked />
        <Radio name="size" label="One" defaultChecked />
        <Radio name="size" label="Two" />
        <NativeSelect label="City" data={["Tokyo", "Osaka"]} defaultValue="Osaka" />
        <Waits />
      </Loading>
    </form>
  ));
  load("ready");
  await expect.poll(() => probe.host.querySelectorAll("input").length).toBe(3);
  await expect.poll(() => probe.seen("City")?.value).toBe("Osaka");
  const shown = () => [
    ...["Box", "One", "Two"].map((label) => probe.seen(label)?.checked),
    probe.seen("City")?.value,
  ];
  const [box, , two] = probe.host.querySelectorAll("input");
  box?.click();
  two?.click();
  expect(await probe.choose("City", "Tokyo")).toBe(true);
  await expect.poll(shown).toEqual([false, false, true, "Tokyo"]);
  probe.host.querySelector("form")?.reset();
  await expect.poll(shown).toEqual([true, true, false, "Osaka"]);
});

test("an agent sees the value of a Radio.Group whose radios come later", async () => {
  const [isLoaded, setLoaded] = createSignal(false);
  const probe = await mount(() => (
    <Radio.Group label="Plan" defaultValue="b">
      <Show when={isLoaded()}>
        <Radio value="a" label="A" />
        <Radio value="b" label="B" />
      </Show>
    </Radio.Group>
  ));
  setLoaded(true);
  await inTheNextTask();
  expect(probe.seen("Plan")).toMatchObject({ value: "b", items: [{ value: "a" }, { value: "b" }] });
});

test("an agent tells cards apart by their values, and reads their names, and does not see a card without a value", async () => {
  const probe = await mount(() => (
    <Radio.Group label="Plan" defaultValue="two">
      <Radio.Card value="one">Same</Radio.Card>
      <Radio.Card value="two">Same</Radio.Card>
      <Radio.Card value={3}>
        <img alt="Visa" />
      </Radio.Card>
      <Radio.Card value="pro">
        <b>Pro</b>
        <p>For teams</p>
      </Radio.Card>
      <Radio.Card>No value</Radio.Card>
    </Radio.Group>
  ));
  expect(probe.seen("Plan")?.items).toMatchObject([
    { value: "one", label: "Same" },
    { value: "two", label: "Same" },
    { value: "3", label: "Visa" },
    { value: "pro", label: "Pro For teams" },
  ]);
  for (const [asked, chosen] of [
    ["one", "one"],
    ["Visa", "3"],
    ["Pro For teams", "pro"],
  ]) {
    expect(await probe.choose("Plan", asked), asked).toBe(true);
    expect(probe.seen("Plan"), asked).toMatchObject({ value: chosen });
  }
});

test("an agent chooses a Radio whose value is empty in a group with nothing chosen", async () => {
  const heard: unknown[] = [];
  const probe = await mount(() => (
    <Radio.Group label="Plan" defaultValue={null} onChange={(value) => heard.push(value)}>
      <Radio value="" label="Any" />
      <Radio value="x" label="X" />
    </Radio.Group>
  ));
  expect(await probe.choose("Plan", "Any")).toBe(true);
  expect(probe.host.querySelector("input")?.checked).toBe(true);
  expect(heard).toEqual([""]);
});

test("an agent does not see the checks and radios outside AgentFields", async () => {
  const probe = await mount(() => <Checkbox label="Inside" />);
  const host = document.createElement("div");
  probe.host.after(host);
  const dispose = render(
    () => (
      <>
        <Checkbox label="Outside" />
        <Switch label="Outside" />
        <Radio.Group label="Outside">
          <Radio value="a" label="A" />
        </Radio.Group>
      </>
    ),
    host,
  );
  open.push(() => {
    dispose();
    host.remove();
  });
  await inTheNextTask();
  expect(probe.entries().map(({ label }) => label)).toEqual(["Inside"]);
});
