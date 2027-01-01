import { render, type JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { Input, InputBase, TextInput } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const nameForm = () =>
  createForm({
    initialValues: { name: "first" },
    validateInputOnBlur: true,
    validate: { name: (value: string) => (value.length < 3 ? "Too short" : null) },
  });

type NameForm = ReturnType<typeof nameForm>;

function mounted(view: (form: NameForm) => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const made: { form?: NameForm } = {};
  const dispose = render(() => view((made.form = nameForm())), host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const input = host.querySelector("input");
  if (made.form === undefined || input === null) throw new Error("no form or no input");
  return { form: made.form, host, input };
}

const fields: readonly {
  readonly name: string;
  readonly view: (form: NameForm) => JSX.Element;
  readonly shown: string;
}[] = [
  { name: "Input", view: (form) => <Input {...form.getInputProps("name")} />, shown: "" },
  {
    name: "Input in an Input.Wrapper given the error",
    view: (form) => (
      <Input.Wrapper error={form.getInputProps("name").error}>
        <Input {...form.getInputProps("name")} />
      </Input.Wrapper>
    ),
    shown: "Too short",
  },
  {
    name: "InputBase",
    view: (form) => <InputBase {...form.getInputProps("name")} />,
    shown: "Too short",
  },
  {
    name: "TextInput",
    view: (form) => <TextInput {...form.getInputProps("name")} />,
    shown: "Too short",
  },
];

test.for(fields)(
  "$name takes the props of a form's field: its value both ways, its validation on blur and its error",
  async ({ view, shown }) => {
    const { form, host, input } = mounted(view);
    expect(input.value, "the initial value").toBe("first");

    await userEvent.click(input);
    expect(form.isTouched("name"), "touched by the focus").toBe(true);

    await userEvent.fill(input, "ab");
    expect(form.getValues().name, "the typed value").toBe("ab");
    expect(input.hasAttribute("aria-invalid"), "before the blur").toBe(false);

    await userEvent.tab();
    await expect.poll(() => input.getAttribute("aria-invalid")).toBe("true");
    expect(host.textContent, "the message").toBe(shown);

    form.setFieldValue("name", "from code");
    flush();
    expect(input.value, "a value set in code").toBe("from code");
    expect(input.hasAttribute("aria-invalid"), "the error once the value changes").toBe(false);
    expect(host.textContent, "no message").toBe("");
  },
);

test("a text field shows the text the app writes for what was typed, also when both are the same number", async () => {
  const [value, setValue] = createSignal("1");
  const { input } = mounted(() => (
    <TextInput
      aria-label="Amount"
      value={value()}
      onChange={(event) => setValue(String(Number(event.currentTarget.value)))}
    />
  ));
  await userEvent.fill(input, "1.0");
  await userEvent.tab();
  await expect.poll(() => input.value).toBe("1");
});
