import { render } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { Checkbox, Input, NativeSelect, PinInput, Radio, Switch, Textarea, TextInput } =
  (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

function draw(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  return host;
}

async function mount(view: () => JSX.Element) {
  const agent = await createAgent();
  const host = draw(() => <AgentFields>{view()}</AgentFields>);
  const refusals = () =>
    agent.snapshot().filter((entry) => entry.component === "field" && entry.offPage !== true);
  return {
    host,
    refusals,
    snapshot: () => agent.snapshot(),
    fill: (ref: string, value: string) =>
      agent.act({ steps: [{ ref, action: "setValue", args: [value] }] }),
  };
}

const told = (values: Readonly<Record<string, unknown>>) => Object.values(values);

const refusedFields: readonly (readonly [string, () => JSX.Element])[] = [
  ["TextInput", () => <TextInput label="Field" error="Not accepted" />],
  ["Textarea", () => <Textarea label="Field" error="Not accepted" />],
  ["NativeSelect", () => <NativeSelect label="Field" data={["a"]} error="Not accepted" />],
  ["Checkbox", () => <Checkbox label="Field" error="Not accepted" />],
  ["Switch", () => <Switch label="Field" error="Not accepted" />],
  [
    "Radio.Group",
    () => (
      <Radio.Group label="Field" error="Not accepted">
        <Radio value="a" label="A" />
      </Radio.Group>
    ),
  ],
  [
    "Input.Wrapper",
    () => (
      <Input.Wrapper label="Field" error="Not accepted">
        <Input />
      </Input.Wrapper>
    ),
  ],
];

for (const [name, view] of refusedFields) {
  test(`an agent reads the error of a ${name} under the label of its field`, async () => {
    const probe = await mount(view);
    await expect
      .poll(probe.refusals)
      .toMatchObject([{ label: "Field", errors: ["Not accepted"], actions: [] }]);
  });
}

test("each answer to an agent holds the error its value left, until a value is accepted", async () => {
  const [error, setError] = createSignal<string>();
  const probe = await mount(() => (
    <TextInput
      label="Name"
      error={error()}
      onChange={(event) => {
        const { value } = event.currentTarget;
        setError(value.length < 3 ? `"${value}" is too short` : undefined);
      }}
    />
  ));
  expect(probe.refusals()).toEqual([]);

  const first = await probe.fill("Name", "x");
  expect(first.appeared).toMatchObject([{ label: "Name", errors: ['"x" is too short'] }]);
  expect(told(first.values)).toContain('"x" is too short');

  const second = await probe.fill("Name", "y");
  expect(told(second.values)).toContain('"y" is too short');
  expect(told(second.values)).not.toContain('"x" is too short');
  expect(probe.refusals()).toMatchObject([{ errors: ['"y" is too short'] }]);

  const accepted = await probe.fill("Name", "long");
  expect(JSON.stringify(accepted)).not.toContain("too short");
  expect(probe.refusals()).toEqual([]);
});

test("an agent is told an error again when the next value is refused for the same reason", async () => {
  const probe = await mount(() => <TextInput label="Name" error="Too short" />);
  await probe.fill("Name", "x");
  expect(told((await probe.fill("Name", "y")).values)).toContain("Too short");
});

test("an agent learns that a secret field is refused, and never reads why", async () => {
  const probe = await mount(() => (
    <>
      <TextInput label="Password" type="password" error="hunter2 is known" />
      <Input.Wrapper label="Code" error="1234 is wrong">
        <PinInput aria-label="Code" />
      </Input.Wrapper>
    </>
  ));
  await expect
    .poll(() => probe.refusals().map(({ errors }) => errors))
    .toEqual([["[redacted]"], ["[redacted]"]]);
  const said = JSON.stringify([probe.snapshot(), await probe.fill("Password", "other")]);
  expect(said).not.toMatch(/hunter2|1234/);
});

test("an agent reads no part of an error that the app keeps from agents", async () => {
  const probe = await mount(() => (
    <>
      <div data-agent-hidden="">
        <TextInput label="Hidden" error="Hidden reason" />
      </div>
      <TextInput
        label="Partly"
        error={
          <>
            Refused <span data-agent-hidden="">by rule 7</span>
          </>
        }
      />
    </>
  ));
  await expect.poll(() => probe.refusals().map(({ label }) => label)).toEqual(["Partly"]);
  const said = JSON.stringify([probe.snapshot(), await probe.fill("Partly", "x")]);
  expect(said).not.toMatch(/Hidden reason|rule 7/);
});

test("an Input.Error that no field points at is told without a label", async () => {
  const probe = await mount(() => <Input.Error>Nothing was saved</Input.Error>);
  await expect.poll(probe.refusals).toMatchObject([{ errors: ["Nothing was saved"] }]);
  expect(probe.refusals()[0]?.label).toBeUndefined();
});

test("the error of a field that waits for data is told once the field is shown", async () => {
  let arrive = (_label: string) => {};
  const label = new Promise<string>((resolve) => {
    arrive = resolve;
  });
  const probe = await mount(() => (
    <Loading fallback="Wait">
      {(() => {
        const name = createMemo(() => label);
        return <TextInput label={name()} error="Required" />;
      })()}
    </Loading>
  ));
  expect(probe.refusals()).toEqual([]);
  arrive("Later");
  await expect.poll(probe.refusals).toMatchObject([{ label: "Later", errors: ["Required"] }]);
});

test("an error keeps its label when the field is drawn again in another order", async () => {
  const [order, setOrder] = createSignal<("label" | "input" | "error")[]>([
    "label",
    "input",
    "error",
  ]);
  const probe = await mount(() => (
    <TextInput label="Name" error="Required" inputWrapperOrder={order()} />
  ));
  await expect.poll(probe.refusals).toMatchObject([{ label: "Name" }]);
  setOrder(["error", "input", "label"]);
  flush();
  await expect.poll(probe.refusals).toMatchObject([{ label: "Name", errors: ["Required"] }]);
});

test("AgentFields changes nothing in the markup of a refused field", async () => {
  const view = () => <TextInput id="same" label="Name" error="Required" />;
  const plain = draw(view);
  const markup = plain.innerHTML;
  for (const close of open.splice(0)) close();
  const probe = await mount(view);
  await expect.poll(probe.refusals).toHaveLength(1);
  expect(probe.host.innerHTML).toBe(markup);
});
