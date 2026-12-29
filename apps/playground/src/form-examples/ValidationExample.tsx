import { Button, Checkbox, Group, Input, Loader, PinInput, Stack, TextInput } from "@osechi/core";
import {
  createForm,
  FORM_INDEX,
  formRootRule,
  hasLength,
  isEmail,
  isNotEmpty,
  matches,
} from "@osechi/form";
import { createSignal, For, Show } from "solid-js";
import { nameRefusal } from "#/src/form-examples/lookups.ts";
import { Readout } from "#/src/Readout.tsx";

function RulesForm() {
  const [outcome, setOutcome] = createSignal("nothing sent");
  const form = createForm({
    focusFirstErrorOnSubmit: false,
    initialValues: {
      password: "",
      repeated: "",
      contact: { phone: "", mail: "" },
      guests: [] as { name: string }[],
    },
    validate: {
      password: hasLength({ min: 6 }, "Six characters or more"),
      repeated: (value, values) => (value === values.password ? null : "Not the same password"),
      contact: {
        [formRootRule]: ({ phone, mail }) =>
          phone === "" && mail === "" ? "Give a phone number or a mail address" : null,
      },
      guests: { [formRootRule]: isNotEmpty("Invite someone") },
    },
  });

  return (
    <form
      aria-label="Rules"
      onSubmit={form.onSubmit(
        () => setOutcome("sent"),
        (errors) => {
          setOutcome(`held back by ${Object.keys(errors).join(", ")}`);
          form.getInputNode(Object.keys(errors)[0] ?? "")?.focus();
        },
      )}
    >
      <Stack gap="sm">
        <TextInput type="password" label="Password" {...form.getInputProps("password")} />
        <TextInput type="password" label="Password again" {...form.getInputProps("repeated")} />
        <TextInput label="Phone" {...form.getInputProps("contact.phone")} />
        <TextInput label="Mail" {...form.getInputProps("contact.mail")} />
        <Show when={form.errors.contact}>
          <Input.Error>{form.errors.contact}</Input.Error>
        </Show>
        <Readout label="Guests" value={form.values.guests.map(({ name }) => name).join(", ")} />
        <Show when={form.errors.guests}>
          <Input.Error>{form.errors.guests}</Input.Error>
        </Show>
        <Group>
          <Button onClick={() => form.insertListItem("guests", { name: "Aya" })}>Invite Aya</Button>
          <Button type="submit">Register</Button>
        </Group>
        <Readout label="Ready to send" value={form.isValid()} />
        <Readout label="Registration" value={outcome()} />
      </Stack>
    </form>
  );
}

function FunctionForm() {
  const form = createForm({
    initialValues: { from: "9", until: "8" },
    validate: ({ from, until }) => ({
      until: Number(until) > Number(from) ? null : `Close after ${from}`,
    }),
  });

  return (
    <form aria-label="One function" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Opens at" {...form.getInputProps("from")} />
        <TextInput label="Closes at" {...form.getInputProps("until")} />
        <Group>
          <Button type="submit">Check the hours</Button>
        </Group>
      </Stack>
    </form>
  );
}

function TimedForm() {
  const form = createForm({
    validateInputOnChange: ["title", `jobs.${FORM_INDEX}.place`],
    validateInputOnBlur: ["mail", "days", "code"],
    clearInputErrorOnChange: false,
    initialValues: {
      title: "",
      mail: "",
      jobs: [{ place: "" }, { place: "" }],
      days: [] as string[],
      code: "",
    },
    validate: {
      title: hasLength({ min: 3 }, "Three letters or more"),
      mail: isEmail("Not an address"),
      jobs: { place: hasLength({ min: 3 }, "Three letters or more") },
      days: isNotEmpty("Choose a day"),
      code: matches(/^\S{4}$/, "Four characters"),
    },
  });

  return (
    <form aria-label="Timing" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="On every change" {...form.getInputProps("title")} />
        <For each={form.values.jobs}>
          {(_, index) => (
            <TextInput
              label={`Place ${index() + 1}, on every change`}
              {...form.getInputProps(`jobs.${index()}.place`)}
            />
          )}
        </For>
        <TextInput label="On leaving" {...form.getInputProps("mail")} />
        <Checkbox.Group label="Days, on leaving" {...form.getInputProps("days")}>
          <Group>
            <Checkbox value="sat" label="Saturday" />
            <Checkbox value="sun" label="Sunday" />
          </Group>
        </Checkbox.Group>
        <Input.Wrapper label="Code, on leaving" error={form.errors.code}>
          <PinInput {...form.getInputProps("code")} error={form.errors.code !== undefined} />
        </Input.Wrapper>
        <Readout label="Days touched" value={form.isTouched("days")} />
        <Readout label="Code touched" value={form.isTouched("code")} />
      </Stack>
    </form>
  );
}

function AskingForm() {
  const [asked, setAsked] = createSignal(0);
  const [outcome, setOutcome] = createSignal("nothing sent");
  const form = createForm({
    validateInputOnChange: ["name"],
    validateDebounce: 300,
    initialValues: { name: "" },
    validate: {
      name: async (value, _values, _path, signal) => {
        setAsked((count) => count + 1);
        return value === "" ? "Choose a name" : await nameRefusal(value, signal);
      },
    },
  });

  return (
    <form
      aria-label="Asks a server"
      onSubmit={form.onSubmit(({ name }) => setOutcome(`${name} is yours`))}
    >
      <Stack gap="sm">
        <TextInput
          label="Shop name"
          rightSection={form.isValidating("name") ? <Loader size="xs" /> : undefined}
          {...form.getInputProps("name")}
        />
        <Group>
          <Button type="submit" loading={form.submitting}>
            Claim the name
          </Button>
        </Group>
        <Readout label="Validating" value={form.validating} />
        <Readout label="Times asked" value={asked()} />
        <Readout label="Claim" value={outcome()} />
      </Stack>
    </form>
  );
}

export function ValidationExample() {
  return (
    <Stack>
      <RulesForm />
      <FunctionForm />
      <TimedForm />
      <AskingForm />
    </Stack>
  );
}
