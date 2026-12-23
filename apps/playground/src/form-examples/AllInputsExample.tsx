import { Button, Group, Input, InputBase, Stack, TextInput } from "@osechi/core";
import { createForm, isNotEmpty } from "@osechi/form";
import { For } from "solid-js";
import { Readout } from "#/src/form-examples/Readout.tsx";

const months = ["January", "February"] as const;
const days = ["Monday", "Tuesday", "Friday"] as const;
const speeds = ["slow", "fast"] as const;

export function AllInputsExample() {
  const form = createForm({
    initialValues: {
      title: "",
      search: "",
      memo: "",
      month: "January",
      days: ["Monday"],
      letter: "",
      gift: false,
      speed: "slow",
    },
    validate: {
      title: isNotEmpty("TextInput is empty"),
      search: isNotEmpty("Input is empty"),
      memo: isNotEmpty("InputBase is empty"),
    },
  });

  return (
    <form aria-label="Every input" onSubmit={form.onSubmit(() => undefined)} onReset={form.onReset}>
      <Stack gap="sm">
        <TextInput label="TextInput" {...form.getInputProps("title")} />
        <Input
          aria-label="Input"
          {...form.getInputProps("search")}
          error={"search" in form.errors}
        />
        <InputBase label="InputBase" {...form.getInputProps("memo")} />
        <div>
          <label for="native-select">Native select</label>{" "}
          <select id="native-select" {...form.getInputProps("month", { withError: false })}>
            <For each={months}>{(month) => <option>{month}</option>}</For>
          </select>
        </div>
        <div>
          <label for="native-select-multiple">Native select with several choices</label>{" "}
          <select
            id="native-select-multiple"
            multiple
            {...form.getInputProps("days", { withError: false })}
          >
            <For each={days}>{(day) => <option>{day}</option>}</For>
          </select>
        </div>
        <label>
          Native textarea <textarea {...form.getInputProps("letter", { withError: false })} />
        </label>
        <label>
          <input
            type="checkbox"
            {...form.getInputProps("gift", { type: "checkbox", withError: false })}
          />{" "}
          Native checkbox
        </label>
        <fieldset>
          <legend>Native radio</legend>
          <For each={speeds}>
            {(speed) => (
              <label>
                <input
                  name="speed"
                  {...form.getInputProps("speed", {
                    type: "radio",
                    value: speed,
                    withError: false,
                  })}
                  type="radio"
                />
                {speed}
              </label>
            )}
          </For>
        </fieldset>
        <Group>
          <Button type="submit">Check the inputs</Button>
          <Button type="reset" variant="default">
            Reset the inputs
          </Button>
        </Group>
        <Readout label="Input values" value={form.values} />
      </Stack>
    </form>
  );
}
