import { Button, Group, SimpleGrid, Stack, TextInput } from "@osechi/core";
import {
  createForm,
  hasLength,
  isEmail,
  isInRange,
  isJSONString,
  isNotEmpty,
  isNotEmptyHTML,
  isOneOf,
  isUrl,
  matches,
  matchesField,
} from "@osechi/form";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const fields = [
  ["isNotEmpty", "filled", "x"],
  ["isEmail", "address", "aya@example.com"],
  ["matches", "colour", "#fab"],
  ["isInRange", "age", "30"],
  ["hasLength", "code", "12345"],
  ["matchesField", "again", "12345"],
  ["isJSONString", "json", '{"a":1}'],
  ["isUrl", "site", "http://localhost/"],
  ["isOneOf", "role", "editor"],
  ["isNotEmptyHTML", "html", "<p>Hello</p>"],
  ["No message", "silent", "x"],
] as const;

const age = isInRange({ min: 18, max: 99 }, "From 18 to 99");

export function ValidatorsExample() {
  const form = createForm({
    initialValues: {
      filled: "",
      address: "",
      colour: "",
      age: "",
      code: "",
      again: "0",
      json: "{",
      site: "",
      role: "",
      html: "<p></p>",
      silent: "",
    },
    validate: {
      filled: isNotEmpty("Write something"),
      address: isEmail("Not an address"),
      colour: matches(/^#[0-9a-f]{3}$/, "A hash and three digits"),
      age: (value) => age(Number(value)),
      code: hasLength(5, "Exactly five characters"),
      again: matchesField("code", "Not the same as hasLength"),
      json: isJSONString("Not JSON"),
      site: isUrl({ allowLocalhost: true }, "Not a web address"),
      role: isOneOf(["reader", "editor"], "Reader or editor"),
      html: isNotEmptyHTML("The markup holds no text"),
      silent: isNotEmpty(),
    },
  });

  return (
    <form aria-label="Every validator" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <SimpleGrid cols={2}>
          <For each={fields}>
            {([label, path]) => <TextInput label={label} {...form.getInputProps(path)} />}
          </For>
        </SimpleGrid>
        <Group>
          <Button type="submit">Run every validator</Button>
          <Button
            onClick={() =>
              form.setValues(Object.fromEntries(fields.map(([, path, valid]) => [path, valid])))
            }
          >
            Fill in valid values
          </Button>
        </Group>
        <Readout label="Failing" value={Object.keys(form.errors).length} />
      </Stack>
    </form>
  );
}
