import { type createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { Checkbox, Radio, Switch } = (await import("#/dist/index.js")) as typeof Library;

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
    await probe.check("News", true);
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
      { label: "Team" },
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
    await probe.choose("Plan", "b");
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
