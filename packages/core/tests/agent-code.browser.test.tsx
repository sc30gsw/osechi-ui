import { type createComponent, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { createPinInput, Input, PinInput } = (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

async function mount(view: () => ReturnType<typeof createComponent>, name = "Code") {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  const cells = () => [
    ...host.querySelectorAll<HTMLInputElement>("[role=group] input:not([type=hidden])"),
  ];
  await expect.poll(() => cells().length).toBeGreaterThan(0);
  await new Promise((resolve) => setTimeout(resolve));
  const act = (action: string, ...args: unknown[]) =>
    agent.act({ steps: [{ ref: name, action, args }] });
  return {
    agent,
    host,
    shown: () => cells().map(({ value }) => value),
    seen: () => agent.snapshot().find((entry) => entry.offPage !== true),
    fill: (...args: unknown[]) => act("setValue", ...args),
    clear: () => act("clear"),
  };
}

test("an agent fills and clears the cells of a PinInput, and the app hears each once", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <PinInput
      aria-label="Code"
      onChange={(code) => heard.push(`change ${code}`)}
      onComplete={(code) => heard.push(`complete ${code}`)}
    />
  ));
  const focused = document.activeElement;
  expect(probe.seen()).toMatchObject({
    component: "pin-input",
    label: "Code",
    actions: ["setValue", "clear"],
  });

  expect((await probe.fill("A12b")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["A", "1", "2", "b"]);
  expect((await probe.clear()).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["", "", "", ""]);
  expect(heard).toEqual(["change A12b", "complete A12b", "change "]);
  expect(document.activeElement, "the focus stays").toBe(focused);
});

test("an agent fills a part of a code, and white space in it is dropped", async () => {
  const probe = await mount(() => <PinInput aria-label="Code" length={6} type="number" />);
  expect((await probe.fill("12 3")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["1", "2", "3", "", "", ""]);
});

test("no agent reads the code, whoever wrote it", async () => {
  const [code, setCode] = createSignal("7391");
  const probe = await mount(() => (
    <PinInput aria-label="Code" value={code()} onChange={(next) => setCode(next)} name="code" />
  ));
  const told: unknown[] = [];
  open.push(probe.agent.subscribe((change) => told.push(change)));
  const answers: unknown[] = [probe.seen()];
  answers.push(await probe.fill("5082"));
  setCode("6417");
  flush();
  answers.push(probe.seen(), await probe.fill("too long"), await probe.fill("90-1"));
  const said = JSON.stringify([answers, told, probe.agent.snapshot()]);
  for (const secret of ["7391", "5082", "6417"]) expect(said).not.toContain(secret);
});

test("an agent is told that a code of refused characters, or of too many, did not go in", async () => {
  const heard: string[] = [];
  const probe = await mount(() => (
    <PinInput
      aria-label="Code"
      type="number"
      defaultValue="12"
      onChange={(code) => heard.push(code)}
    />
  ));
  for (const refused of ["12a4", "12345", null, ["1", "2"]])
    expect((await probe.fill(refused)).ok, JSON.stringify(refused)).toBe(false);
  expect(probe.shown()).toEqual(["1", "2", "", ""]);
  expect(heard).toEqual([]);
});

test("an agent neither fills nor clears a PinInput that is disabled or read-only", async () => {
  const [off, setOff] = createSignal<{ disabled?: boolean; readOnly?: boolean }>({
    disabled: true,
  });
  const probe = await mount(() => (
    <PinInput
      aria-label="Code"
      defaultValue="1234"
      disabled={off().disabled}
      readOnly={off().readOnly}
    />
  ));
  for (const state of [{ disabled: true }, { readOnly: true }]) {
    setOff(state);
    flush();
    expect((await probe.fill("5678")).ok, JSON.stringify(state)).toBe(false);
    expect((await probe.clear()).ok, JSON.stringify(state)).toBe(false);
    expect(probe.shown()).toEqual(["1", "2", "3", "4"]);
  }
  setOff({});
  flush();
  expect((await probe.fill("5678")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["5", "6", "7", "8"]);
});

test("a code the app refuses goes back, and the agent can ask for it again", async () => {
  const [takes, setTakes] = createSignal(false);
  const [code, setCode] = createSignal("12");
  const asked: string[] = [];
  const probe = await mount(() => (
    <PinInput
      aria-label="Code"
      value={code()}
      onChange={(next) => {
        asked.push(next);
        if (takes()) setCode(next);
      }}
    />
  ));
  await probe.fill("3456");
  await expect.poll(probe.shown).toEqual(["1", "2", "", ""]);
  setTakes(true);
  flush();
  await probe.fill("3456");
  await expect.poll(probe.shown).toEqual(["3", "4", "5", "6"]);
  expect(asked).toEqual(["3456", "3456"]);
});

test("a listener tells what the agent wrote from what the user typed", async () => {
  const probe = await mount(() => <PinInput aria-label="Code" />);
  const sources: string[] = [];
  open.push(probe.agent.subscribe(({ source }) => sources.push(source)));
  await probe.fill("1234");
  await probe.clear();
  probe.host.querySelector("input")?.focus();
  document.execCommand("insertText", false, "5");
  await expect.poll(probe.shown).toEqual(["5", "", "", ""]);
  await expect.poll(() => sources).toEqual(["agent", "agent", "programmatic"]);
});

test("an agent asks again for a code after the app failed to take it", async () => {
  let fails = true;
  const [code, setCode] = createSignal("");
  const probe = await mount(() => (
    <PinInput
      aria-label="Code"
      value={code()}
      onChange={(next) => {
        if (fails) throw new Error("The app cannot take it.");
        setCode(next);
      }}
    />
  ));
  expect((await probe.fill("1234")).ok).toBe(false);
  expect(probe.seen()).toMatchObject({ value: "" });
  fails = false;
  expect((await probe.fill("1234")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["1", "2", "3", "4"]);
});

test("an agent puts back the shown code while another one waits for the app", async () => {
  const asked: string[] = [];
  const [code, setCode] = createSignal("1234");
  const probe = await mount(() => (
    <PinInput aria-label="Code" value={code()} onChange={(next) => asked.push(next)} />
  ));
  expect((await probe.fill("5678")).ok).toBe(true);
  expect((await probe.fill("1234")).ok).toBe(true);
  setCode(asked.at(-1) ?? "");
  flush();
  expect(asked).toEqual(["5678", "1234"]);
  expect(probe.shown()).toEqual(["1", "2", "3", "4"]);
});

test("an agent neither fills nor clears a PinInput whose cells the page turns off", async () => {
  const probe = await mount(() => (
    <fieldset disabled>
      <PinInput aria-label="Code" defaultValue="12" />
    </fieldset>
  ));
  expect((await probe.fill("5678")).ok).toBe(false);
  expect((await probe.clear()).ok).toBe(false);
  expect(probe.shown()).toEqual(["1", "2", "", ""]);
});

test("an agent fills a PinInput that createPinInput holds", async () => {
  const heard: string[] = [];
  const code = createPinInput({ length: 3, onComplete: (whole) => heard.push(whole) });
  const probe = await mount(() => <PinInput aria-label="Code" controller={code} />);
  expect((await probe.fill("1234")).ok).toBe(false);
  expect((await probe.fill("123")).ok).toBe(true);
  await expect.poll(code.value).toBe("123");
  code.clear();
  flush();
  expect((await probe.fill("123")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["1", "2", "3"]);
  expect(heard).toEqual(["123", "123"]);
});

test("an agent finds a PinInput by the label of its Input.Wrapper", async () => {
  const probe = await mount(
    () => (
      <Input.Wrapper label="Voucher">
        <PinInput />
      </Input.Wrapper>
    ),
    "Voucher",
  );
  expect((await probe.fill("AB12")).ok).toBe(true);
  await expect.poll(probe.shown).toEqual(["A", "B", "1", "2"]);
});

test("an agent does not see a PinInput outside AgentFields", async () => {
  const probe = await mount(() => <PinInput aria-label="Sign-in code" />);
  const host = document.createElement("div");
  probe.host.after(host);
  const dispose = render(() => <PinInput aria-label="Outside" />, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const labels = probe.agent
    .snapshot()
    .flatMap((entry) => (entry.offPage === true ? [] : [entry.label]));
  expect(labels).toEqual(["Sign-in code"]);
});
