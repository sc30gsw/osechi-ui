import { Button, createPinInput, PinInput, Stack } from "@osechi/core";
import { Errored, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

type Canvas = ReturnType<typeof within>;

const cellsIn = (canvas: Canvas): HTMLInputElement[] => canvas.getAllByLabelText(/ \d+ of \d+$/);

const shownIn = (canvas: Canvas) => cellsIn(canvas).map(({ value }) => value);

const meta = {
  component: PinInput,
  argTypes: argTypesOf(PinInput),
  args: { "aria-label": "Sign-in code" },
} satisfies ComponentMeta<typeof PinInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Typed: Story = {
  args: { onChange: fn(), onComplete: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("4a7");
    await expect(shownIn(canvas)).toEqual(["4", "a", "7", ""]);
    await expect(cellsIn(canvas)[3]).toHaveFocus();
    await expect(args.onChange).toHaveBeenLastCalledWith("4a7");
    await expect(args.onComplete).not.toHaveBeenCalled();
    await userEvent.keyboard("9");
    await expect(args.onComplete).toHaveBeenCalledExactlyOnceWith("4a79");
  },
};

export const Pasted: Story = {
  args: { length: 6, type: "number" },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.paste("482 913");
    await expect(shownIn(canvas)).toEqual(["4", "8", "2", "9", "1", "3"]);
  },
};

export const DigitsOnly: Story = {
  args: { type: "number" },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("a7");
    await expect(shownIn(canvas)).toEqual(["7", "", "", ""]);
  },
};

export const Alphanumeric: Story = {
  args: { type: "alphanumeric" },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("-a");
    await expect(shownIn(canvas)).toEqual(["a", "", "", ""]);
  },
};

export const LettersOfItsOwn: Story = {
  args: { type: /^[A-F]+$/ },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("aGC");
    await expect(shownIn(canvas)).toEqual(["C", "", "", ""]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: "12" },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[2]);
    await userEvent.keyboard("3");
    await waitFor(() => expect(shownIn(canvas)).toEqual(["1", "2", "", ""]));
  },
};

export const GivenFirst: Story = {
  args: { defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(shownIn(canvas)).toEqual(["1", "2", "", ""]);
    await userEvent.click(cellsIn(canvas)[2]);
    await userEvent.keyboard("3");
    await expect(shownIn(canvas)).toEqual(["1", "2", "3", ""]);
  },
};

export const Masked: Story = {
  args: { mask: true, defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("type", "password");
  },
};

export const NotMasked: Story = {
  args: { mask: false, defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("type", "text");
  },
};

const inputTypes = ["text", "password", "tel", "number", "email", "url", "search"] as const;

export const EveryInputType: Story = {
  render: (args) => (
    <Stack>
      <For each={inputTypes}>
        {(inputType) => <PinInput {...args} aria-label={inputType} inputType={inputType} />}
      </For>
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const inputType of inputTypes) {
      const group = canvas.getByRole("group", { name: inputType });
      const cells = cellsIn(within(group));
      await expect(cells[0]).toHaveAttribute("type", inputType);
      await userEvent.click(cells[0]);
      await userEvent.keyboard("12");
      await expect(shownIn(within(group))).toEqual(["1", "2", "", ""]);
    }
  },
};

const inputModes = ["none", "text", "tel", "url", "email", "numeric", "decimal", "search"] as const;

export const EveryInputMode: Story = {
  render: (args) => (
    <Stack>
      <For each={inputModes}>
        {(inputMode) => <PinInput {...args} aria-label={inputMode} inputMode={inputMode} />}
      </For>
    </Stack>
  ),
  play: async ({ canvas }) => {
    for (const inputMode of inputModes) {
      const group = canvas.getByRole("group", { name: inputMode });
      await expect(cellsIn(within(group))[0]).toHaveAttribute("inputmode", inputMode);
    }
  },
};

export const OfferedByTheDevice: Story = {
  args: { oneTimeCode: true },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("autocomplete", "one-time-code");
  },
};

export const NotOfferedByTheDevice: Story = {
  args: { oneTimeCode: false },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("autocomplete", "off");
  },
};

export const MovesTheFocus: Story = {
  args: { manageFocus: true },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("1");
    await expect(cellsIn(canvas)[1]).toHaveFocus();
  },
};

export const KeepsTheFocusStill: Story = {
  args: { manageFocus: false },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("1");
    await expect(shownIn(canvas)).toEqual(["1", "", "", ""]);
    await expect(cellsIn(canvas)[0]).toHaveFocus();
  },
};

export const FocusedAtFirst: Story = {
  args: { autoFocus: true },
  play: async ({ canvas }) => {
    await waitFor(() => expect(cellsIn(canvas)[0]).toHaveFocus());
  },
};

export const NotFocusedAtFirst: Story = {
  args: { autoFocus: false },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).not.toHaveAttribute("autofocus");
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: "12" },
  play: async ({ canvas }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("9{Backspace}");
    await expect(shownIn(canvas)).toEqual(["1", "2", "", ""]);
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).not.toHaveAttribute("readonly");
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "12" },
  play: async ({ canvas }) => {
    for (const cell of cellsIn(canvas)) await expect(cell).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    for (const cell of cellsIn(canvas)) await expect(cell).toBeEnabled();
  },
};

export const WithError: Story = {
  args: { error: true, defaultValue: "1234" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toBeInvalid();
  },
};

export const WithoutError: Story = {
  args: { error: false },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toBeValid();
  },
};

export const WithSuccess: Story = {
  args: { success: true, defaultValue: "1234" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("data-success");
  },
};

export const WithoutSuccess: Story = {
  args: { success: false },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).not.toHaveAttribute("data-success");
  },
};

export const WithAPlaceholderOfItsOwn: Story = {
  args: { placeholder: "–" },
  play: async ({ canvas }) => {
    const [first] = cellsIn(canvas);
    await expect(first).toHaveAttribute("placeholder", "–");
    await userEvent.click(first);
    await expect(first).toHaveAttribute("placeholder", "");
  },
};

export const DefaultVariant: Story = {
  args: { variant: "default", defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("data-variant", "default");
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled", defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("data-variant", "filled");
  },
};

export const UnstyledVariant: Story = {
  args: { variant: "unstyled", defaultValue: "12" },
  play: async ({ canvas }) => {
    await expect(cellsIn(canvas)[0]).toHaveAttribute("data-variant", "unstyled");
  },
};

export const EverySize: Story = {
  render: (args) => (
    <Stack>
      <For each={["xs", "sm", "md", "lg", "xl", 80] as const}>
        {(size) => <PinInput {...args} aria-label={`Size ${size}`} size={size} />}
      </For>
    </Stack>
  ),
  args: { defaultValue: "12" },
};

export const SpacedAndRounded: Story = {
  args: { gap: "xl", radius: "xl", defaultValue: "12" },
  play: async ({ canvas }) => {
    const [first, second] = cellsIn(canvas).map((cell) => cell.getBoundingClientRect());
    await expect(second.left - first.right).toBe(32);
  },
};

export const NamedOneByOne: Story = {
  args: { getInputProps: (index) => ({ "aria-label": `Digit ${index + 1}` }) },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("Digit 1")).toBeInTheDocument();
    await expect(canvas.getByLabelText("Digit 4")).toBeInTheDocument();
  },
};

export const NamedByPlace: Story = {
  args: { ariaLabel: "One character of the code" },
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText("One character of the code 4 of 4")).toBeInTheDocument();
  },
};

export const InAForm: Story = {
  args: { name: "code", form: "sign-in", hiddenInputProps: { id: "carrier" } },
  render: (args) => (
    <Stack>
      <form id="sign-in" aria-label="Sign in" />
      <PinInput {...args} />
    </Stack>
  ),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(cellsIn(canvas)[0]);
    await userEvent.keyboard("12");
    await expect(new FormData(canvas.getByRole("form")).get("code")).toBe("12");
    await expect(canvasElement.querySelector("#carrier")).toHaveValue("12");
  },
};

export const GivesItsFirstCellAndItsRoot: Story = {
  args: { ref: fn(), rootRef: fn() },
  play: async ({ args, canvas }) => {
    await expect(args.ref).toHaveBeenCalledExactlyOnceWith(cellsIn(canvas)[0]);
    await expect(args.rootRef).toHaveBeenCalledExactlyOnceWith(canvas.getByRole("group"));
  },
};

export const DrivenFromOutside: Story = {
  render: (args) => {
    const code = createPinInput({ length: 4, defaultValue: "12" });
    return (
      <Stack>
        <Errored fallback="The controller is not one of createPinInput.">
          <PinInput {...args} controller={code} />
        </Errored>
        <Button
          onClick={() => {
            code.clear();
            code.focus(0);
          }}
        >
          Start again
        </Button>
        <Button disabled={code.isComplete()} onClick={code.focusNext}>
          Next cell
        </Button>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const again = canvas.getByRole("button", { name: "Start again" });
    await userEvent.click(again);
    await expect(cellsIn(canvas)[0]).toHaveFocus();
    await userEvent.click(canvas.getByRole("button", { name: "Next cell" }));
    await expect(cellsIn(canvas)[1]).toHaveFocus();
    await userEvent.click(again);
    await userEvent.keyboard("7788");
    await expect(canvas.getByRole("button", { name: "Next cell" })).toBeDisabled();
  },
};
