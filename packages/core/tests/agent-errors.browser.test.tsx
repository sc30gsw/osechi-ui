import { render } from "@solidjs/web";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { serverPage } from "#/tests/server-page.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const library = await builtLibraries<LibraryExports>();
const { Collapse, Input, Modal, PinInput, TextInput } = library;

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
    agent,
    host,
    refusals,
    snapshot: () => agent.snapshot(),
    fill: (ref: string, value: string) =>
      agent.act({ steps: [{ ref, action: "setValue", args: [value] }] }),
  };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

const told = (values: Readonly<Record<string, unknown>>) => Object.values(values);

type ShowsAnError = {
  [Name in keyof LibraryExports]: LibraryExports[Name] extends (props: infer Props) => JSX.Element
    ? "error" | "label" extends keyof Props
      ? Name
      : never
    : never;
}[keyof LibraryExports];

const refused = { label: "Field", error: "Not accepted" } as const;

const refusedFields = {
  Autocomplete: () => <library.Autocomplete {...refused} data={["a"]} />,
  Cascader: () => <library.Cascader {...refused} data={[{ value: "a" }]} />,
  Checkbox: () => <library.Checkbox {...refused} />,
  CheckboxGroup: () => <library.Checkbox.Group {...refused} />,
  FileInput: () => <library.FileInput {...refused} />,
  InputBase: () => <library.InputBase {...refused} />,
  InputWrapper: () => (
    <library.Input.Wrapper {...refused}>
      <Input />
    </library.Input.Wrapper>
  ),
  JsonInput: () => <library.JsonInput {...refused} />,
  MaskInput: () => <library.MaskInput {...refused} mask="999" />,
  MultiSelect: () => <library.MultiSelect {...refused} data={["a"]} />,
  NativeSelect: () => <library.NativeSelect {...refused} data={["a"]} />,
  PasswordInput: () => <library.PasswordInput {...refused} />,
  PillsInput: () => <library.PillsInput {...refused} />,
  Radio: () => <library.Radio {...refused} value="a" />,
  RadioGroup: () => (
    <library.Radio.Group {...refused}>
      <library.Radio value="a" label="A" />
    </library.Radio.Group>
  ),
  Select: () => <library.Select {...refused} data={["a"]} />,
  Switch: () => <library.Switch {...refused} />,
  SwitchGroup: () => <library.Switch.Group {...refused} />,
  TextInput: () => <library.TextInput {...refused} />,
  Textarea: () => <library.Textarea {...refused} />,
  TimeInput: () => <library.TimeInput {...refused} />,
  TimePicker: () => <library.TimePicker {...refused} />,
  NumberInput: () => <library.NumberInput {...refused} />,
  DatePickerInput: () => <library.DatePickerInput {...refused} />,
  MonthPickerInput: () => <library.MonthPickerInput {...refused} />,
  YearPickerInput: () => <library.YearPickerInput {...refused} />,
  QuarterPickerInput: () => <library.QuarterPickerInput {...refused} />,
  WeekPickerInput: () => <library.WeekPickerInput {...refused} />,
  PickerInputBase: () => (
    <library.PickerInputBase
      {...refused}
      dropdownOpened={false}
      onDropdownChange={() => undefined}
    />
  ),
} satisfies {
  readonly [
    Name in keyof LibraryExports as Name extends ShowsAnError ? Name : never
  ]: () => JSX.Element;
};

for (const [name, view] of Object.entries(refusedFields)) {
  const said = name === "PasswordInput" ? "[redacted]" : "Not accepted";
  test(`an agent reads the error of a ${name} with the label of its field`, async () => {
    const probe = await mount(view);
    await expect
      .poll(probe.refusals)
      .toMatchObject([{ value: `Field: ${said}`, errors: [said], actions: [] }]);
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
  expect(first.appeared).toMatchObject([{ errors: ['"x" is too short'] }]);
  expect(told(first.values)).toContain('Name: "x" is too short');

  const second = await probe.fill("Name", "y");
  expect(told(second.values)).toContain('Name: "y" is too short');
  expect(JSON.stringify(second)).not.toContain('\\"x\\" is too short');
  expect(probe.refusals()).toMatchObject([{ errors: ['"y" is too short'] }]);

  const accepted = await probe.fill("Name", "long");
  expect(JSON.stringify(accepted)).not.toContain("too short");
  expect(probe.refusals()).toEqual([]);
});

test("an agent is told an error again when the next value is refused for the same reason", async () => {
  const probe = await mount(() => <TextInput label="Name" error="Too short" />);
  await probe.fill("Name", "x");
  expect(told((await probe.fill("Name", "y")).values)).toContain("Name: Too short");
});

test("an agent finds a refused field by its label as it finds any other", async () => {
  const probe = await mount(() => <TextInput label="Name" error="Too short" />);
  const answer = await probe.agent.act({
    steps: [
      { ref: "Name", action: "setValue", args: ["x"] },
      { ref: "Name", action: "expect", args: ["x"] },
    ],
  });
  expect(answer.error).toBeUndefined();
});

const secretFields: readonly (readonly [string, () => JSX.Element])[] = [
  ["a password", () => <TextInput label="Secret" type="password" error="hunter2 is known" />],
  [
    "a password with its own description",
    () => (
      <TextInput label="Secret" type="password" aria-describedby="hint" error="hunter2 is known" />
    ),
  ],
  [
    "a password without ARIA",
    () => <TextInput label="Secret" type="password" withAria={false} error="hunter2 is known" />,
  ],
  [
    "a PinInput",
    () => (
      <Input.Wrapper label="Secret" error="hunter2 is known">
        <PinInput />
      </Input.Wrapper>
    ),
  ],
  ["a PasswordInput", () => <library.PasswordInput label="Secret" error="hunter2 is known" />],
  [
    "a PasswordInput that is shown from the start",
    () => (
      <library.PasswordInput
        label="Secret"
        autocomplete="off"
        defaultVisible
        error="hunter2 is known"
      />
    ),
  ],
  [
    "a field marked as secret",
    () => (
      <Input.Wrapper label="Secret" error="hunter2 is known">
        <div data-agent-secret="">
          <Input />
        </div>
      </Input.Wrapper>
    ),
  ],
];

for (const [name, view] of secretFields) {
  test(`an agent learns that ${name} is refused, and never reads why`, async () => {
    const probe = await mount(view);
    await expect.poll(probe.refusals).toHaveLength(1);
    expect(probe.refusals()).toMatchObject([
      { value: "Secret: [redacted]", errors: ["[redacted]"] },
    ]);
    const said = JSON.stringify([probe.snapshot(), await probe.fill("Secret", "other")]);
    expect(said).not.toContain("hunter2");
  });
}

test("an agent fills a PasswordInput that is shown, and never reads what it holds", async () => {
  const probe = await mount(() => (
    <library.PasswordInput
      label="Secret"
      autocomplete="off"
      defaultVisible
      defaultValue="hunter2"
    />
  ));
  expect(JSON.stringify(probe.snapshot())).not.toContain("hunter2");
  const answer = await probe.fill("Secret", "other1");
  expect(answer.ok).toBe(true);
  expect(probe.host.querySelector("input")?.value).toBe("other1");
  expect(JSON.stringify([answer, probe.snapshot()])).not.toContain("other1");
});

test("an error that stays while its field becomes a password is no longer read", async () => {
  const [type, setType] = createSignal("text");
  const [drawn, setDrawn] = createSignal(false);
  const probe = await mount(() => (
    <Input.Wrapper label="Secret" error="hunter2 is known">
      <Show when={drawn()}>
        <Input type={type()} />
      </Show>
    </Input.Wrapper>
  ));
  await expect.poll(probe.refusals).toHaveLength(1);
  setDrawn(true);
  setType("password");
  flush();
  await expect.poll(probe.refusals).toMatchObject([{ value: "Secret: [redacted]" }]);
});

test("an error tells nothing of a password that is shown, now or later", async () => {
  const [type, setType] = createSignal("password");
  const [error, setError] = createSignal<string>();
  const probe = await mount(() => (
    <TextInput
      label="Secret"
      type={type()}
      error={error()}
      onChange={(event) => setError(`${event.currentTarget.value} is known`)}
    />
  ));
  setType("text");
  flush();
  const answer = await probe.fill("Secret", "hunter2");
  expect(told(answer.values)).toContain("Secret: [redacted]");
  expect(JSON.stringify([answer, probe.snapshot()])).not.toContain("hunter2 is known");
});

const nestedErrors: readonly (readonly [string, (isPassword: boolean) => JSX.Element])[] = [
  ["becomes a password", (isPassword) => <Input type={isPassword ? "password" : "text"} />],
  [
    "is drawn later",
    (isPassword) => (
      <Show when={isPassword}>
        <Input type="password" />
      </Show>
    ),
  ],
  ["is a plain input", (isPassword) => <input type={isPassword ? "password" : "text"} />],
];

for (const [name, control] of nestedErrors) {
  test(`an Input.Error deeper in a wrapper is not read once its field ${name}`, async () => {
    const [isPassword, setPassword] = createSignal(false);
    const probe = await mount(() => (
      <Input.Wrapper label="Secret">
        {control(isPassword())}
        <div>
          <Input.Error>hunter2 is known</Input.Error>
        </div>
      </Input.Wrapper>
    ));
    await expect.poll(probe.refusals).toHaveLength(1);
    setPassword(true);
    flush();
    await expect.poll(probe.refusals).toMatchObject([{ value: "Secret: [redacted]" }]);
  });
}

test("an error tells nothing of a password in a plain Input that is shown", async () => {
  const [type, setType] = createSignal("password");
  const [error, setError] = createSignal<string>();
  const probe = await mount(() => (
    <Input.Wrapper label="Secret" error={error()}>
      <Input type={type()} />
    </Input.Wrapper>
  ));
  setType("text");
  flush();
  await settled();
  setError("hunter2 is known");
  await expect.poll(probe.refusals).toMatchObject([{ value: "Secret: [redacted]" }]);
  expect(JSON.stringify(probe.snapshot())).not.toContain("is known");
});

const keptBack: readonly (readonly [string, (type: string) => JSX.Element])[] = [
  [
    "hidden",
    (type) => <TextInput label="Name" type={type} error="Kept" errorProps={{ hidden: true }} />,
  ],
  [
    "not displayed",
    (type) => (
      <TextInput
        label="Name"
        type={type}
        error="Kept"
        errorProps={{ style: { display: "none" } }}
      />
    ),
  ],
  [
    "in a closed Collapse",
    (type) => (
      <Input.Wrapper label="Name">
        <Input type={type} />
        <Collapse expanded={false} keepMounted>
          <Input.Error>Kept</Input.Error>
        </Collapse>
      </Input.Wrapper>
    ),
  ],
  [
    "in a part that the app hides from agents",
    (type) => (
      <Input.Wrapper label="Name">
        <Input type={type} />
        <div data-agent-hidden="">
          <Input.Error>Kept</Input.Error>
        </div>
      </Input.Wrapper>
    ),
  ],
];

for (const [name, view] of keptBack) {
  for (const type of ["text", "password"]) {
    test(`an error of a ${type} field that is ${name} is not told`, async () => {
      const probe = await mount(() => (
        <>
          {view(type)}
          <TextInput label="Seen" error="Required" />
        </>
      ));
      await expect.poll(probe.refusals).toMatchObject([{ value: "Seen: Required" }]);
      expect(JSON.stringify(probe.refusals())).not.toContain("Name");
    });
  }
}

test("an error tells nothing of a password that is shown as it is refused", async () => {
  const [type, setType] = createSignal("password");
  const [error, setError] = createSignal<string>();
  const probe = await mount(() => (
    <Input.Wrapper label="Secret" error={error()}>
      <Input type={type()} />
    </Input.Wrapper>
  ));
  setType("text");
  setError("hunter2 is known");
  flush();
  await settled();
  expect(probe.refusals()).toMatchObject([{ value: "Secret: [redacted]" }]);
});

for (const [type, error] of [
  ["text", "Required"],
  ["password", "[redacted]"],
] as const) {
  test(`the error of a ${type} field is told once the closed part it is in opens, and not when it closes`, async () => {
    const [opened, setOpened] = createSignal(false);
    const probe = await mount(() => (
      <Collapse expanded={opened()} keepMounted transitionDuration={0}>
        <TextInput label="Name" type={type} error="Required" />
      </Collapse>
    ));
    await settled();
    expect(probe.refusals()).toEqual([]);
    setOpened(true);
    await expect.poll(probe.refusals).toMatchObject([{ value: `Name: ${error}` }]);
    setOpened(false);
    await expect.poll(probe.refusals).toEqual([]);
  });
}

test("an error that the app marks as secret is told as redacted", async () => {
  const probe = await mount(() => (
    <TextInput label="Name" error="Kept" errorProps={{ "data-agent-secret": "" }} />
  ));
  await expect.poll(probe.refusals).toMatchObject([{ errors: ["[redacted]"] }]);
  expect(JSON.stringify(probe.refusals())).not.toContain("Kept");
});

test("nothing around a secret field tells an agent its error", async () => {
  const secret = () => <TextInput label="Secret" type="password" error="hunter2 is known" />;
  const probe = await mount(() => (
    <>
      <Modal opened onClose={() => {}} label="Login">
        {secret()}
      </Modal>
      <ul>
        <li>{secret()}</li>
      </ul>
    </>
  ));
  await expect.poll(probe.refusals).toHaveLength(2);
  expect(JSON.stringify(probe.snapshot())).not.toContain("hunter2");
});

test("a password in a shadow root keeps its error to itself", async () => {
  const agent = await createAgent();
  const outer = document.body.appendChild(document.createElement("div"));
  const host = outer.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <AgentFields>
        <TextInput label="Secret" type="password" error="hunter2 is known" />
      </AgentFields>
    ),
    host,
  );
  open.push(() => {
    dispose();
    outer.remove();
  });
  await expect
    .poll(() => agent.snapshot())
    .toContainEqual(expect.objectContaining({ value: "Secret: [redacted]" }));
  expect(JSON.stringify(agent.snapshot())).not.toContain("hunter2");
});

test("an agent reads the words of an error as a person sees them", async () => {
  const block = { display: "block" } as const;
  const probe = await mount(() => (
    <TextInput
      label="Name"
      error={
        <>
          <span style={block}>Too short</span>
          <span style={block}>
            No
            <br />
            <b>dig</b>it
          </span>
          <span hidden>trace 77</span>
          <span aria-hidden="true">X</span>
          <span data-agent-hidden="">rule 7</span>
          <span data-agent-secret="">key 7</span>
        </>
      }
    />
  ));
  await expect
    .poll(probe.refusals)
    .toMatchObject([{ value: "Name: Too short No digit", errors: ["Too short No digit"] }]);
  expect(JSON.stringify(probe.snapshot())).not.toMatch(/77|rule|key/);
});

test("an agent reads no error of a part that the app hides from agents", async () => {
  const probe = await mount(() => (
    <>
      <div data-agent-hidden="">
        <TextInput label="Hidden" error="Hidden reason" />
      </div>
      <TextInput label="Seen" error="Required" />
    </>
  ));
  await expect.poll(probe.refusals).toMatchObject([{ value: "Seen: Required" }]);
  expect(JSON.stringify(probe.snapshot())).not.toContain("Hidden");
});

test("an Input.Error that no field points at is told without the label of a field", async () => {
  const probe = await mount(() => <Input.Error>Nothing was saved</Input.Error>);
  await expect.poll(probe.refusals).toMatchObject([{ value: "Nothing was saved" }]);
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
  await expect.poll(probe.refusals).toMatchObject([{ value: "Later: Required" }]);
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
  await expect.poll(probe.refusals).toMatchObject([{ value: "Name: Required" }]);
  setOrder(["error", "input", "label"]);
  flush();
  await expect.poll(probe.refusals).toMatchObject([{ value: "Name: Required" }]);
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

test("the error that the server drew stays on the page as it hydrates", async () => {
  const props = { label: "Name", error: "Required" };
  const { host, hydrate } = await serverPage("TextInput", props, { forAgents: true });
  const drawn = host.querySelector("p");
  expect(drawn?.textContent).toBe("Required");
  hydrate();
  await settled();
  await settled();
  expect(host.querySelector("p")).toBe(drawn);
});
