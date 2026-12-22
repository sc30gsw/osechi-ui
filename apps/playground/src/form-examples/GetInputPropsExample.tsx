import { Button, Group, Stack, TextInput } from "@osechi/core";
import { createForm, type InputProps } from "@osechi/form";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const sizes = ["small", "large"] as const;
const marks = [1, 2, 3] as const;

function Marks(props: { input: InputProps<number> }) {
  return (
    <Group role="group" aria-label="Marks">
      <For each={marks}>
        {(mark) => (
          <Button
            variant={props.input.value === mark ? "filled" : "default"}
            aria-pressed={props.input.value === mark ? "true" : "false"}
            onClick={() => props.input.onChange(mark)}
          >
            {mark}
          </Button>
        )}
      </For>
    </Group>
  );
}

export function GetInputPropsExample() {
  const form = createForm({
    initialValues: { owner: "", size: "small", marks: 1 },
    enhanceGetInputProps: ({ form, options }) => ({
      disabled: !form.initialized,
      ...(options.private === true ? { description: "Only you can see this" } : {}),
    }),
  });

  return (
    <form aria-label="Box" onSubmit={form.onSubmit(() => undefined)}>
      <Stack gap="sm">
        <TextInput label="Owner" {...form.getInputProps("owner", { private: true })} />
        <fieldset>
          <legend>Box size</legend>
          <For each={sizes}>
            {(size) => (
              <label>
                <input
                  name="box-size"
                  {...form.getInputProps("size", { type: "radio", value: size, withError: false })}
                  type="radio"
                />
                {size}
              </label>
            )}
          </For>
        </fieldset>
        <Marks input={form.getInputProps("marks")} />
        <Group>
          <Button
            onClick={() => form.initialize({ owner: "Aya", size: "large", marks: 2 })}
            disabled={form.initialized}
          >
            Unlock with the saved box
          </Button>
        </Group>
        <Readout label="Box values" value={form.values} />
      </Stack>
    </form>
  );
}
