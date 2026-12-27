import { createSignal } from "solid-js";
import { createEditable, Editable } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Editable,
  argTypes: argTypesOf(Editable),
  args: { "aria-label": "Drink", defaultValue: "Green tea" },
} satisfies ComponentMeta<typeof Editable>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

type Canvas = ReturnType<typeof within>;

const preview = (canvas: Canvas) => canvas.getByRole("button", { name: /^Drink / });

const press = async (canvas: Canvas) => {
  await userEvent.click(preview(canvas));
  return canvas.findByRole("textbox", { name: "Drink" });
};

const focusedField = async (canvas: Canvas) => {
  const field = canvas.getByRole("textbox", { name: "Drink" });
  await waitFor(() => expect(field).toHaveFocus());
  return field;
};

const noField = (canvas: Canvas) => expect(canvas.queryByRole("textbox")).toBeNull();

export const Default: Story = {
  args: {
    activationMode: "focus",
    autosize: false,
    defaultEditing: false,
    disabled: false,
    multiline: false,
    onChange: fn(),
    onEditingChange: fn(),
    onValueCommit: fn(),
    onValueRevert: fn(),
    readOnly: false,
    selectOnFocus: true,
    submitMode: "both",
  },
  play: async ({ canvas, args }) => {
    await noField(canvas);
    await userEvent.tab();
    const field = await focusedField(canvas);
    await expect(field).toHaveProperty("localName", "input");
    await expect(args.onEditingChange).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard("Milk{Enter}");
    await waitFor(() => expect(preview(canvas)).toHaveTextContent("Milk"));
    await expect(args.onChange).toHaveBeenLastCalledWith("Milk");
    await expect(args.onValueCommit).toHaveBeenCalledWith("Milk");
    await userEvent.keyboard("{Enter}");
    await focusedField(canvas);
    await userEvent.keyboard("Water{Escape}");
    await waitFor(() => expect(preview(canvas)).toHaveTextContent("Milk"));
    await expect(args.onValueRevert).toHaveBeenCalledWith("Milk");
    await press(canvas);
    await userEvent.keyboard("Water");
    await userEvent.tab();
    await waitFor(() => expect(preview(canvas)).toHaveTextContent("Water"));
  },
};

export const Edited: Story = {
  args: { defaultEditing: true, submitMode: "none" },
  play: async ({ canvas }) => {
    await focusedField(canvas);
    await userEvent.keyboard("Milk{Enter}");
    await userEvent.tab();
    await expect(canvas.getByRole("textbox")).toHaveValue("Milk");
  },
};

export const SubmitWithEnter: Story = {
  args: { submitMode: "enter" },
  play: async ({ canvas }) => {
    await press(canvas);
    await userEvent.tab();
    await expect(canvas.getByRole("textbox")).toBeVisible();
    await userEvent.type(canvas.getByRole("textbox"), "{Enter}");
    await waitFor(() => noField(canvas));
  },
};

export const SubmitOnBlur: Story = {
  args: { submitMode: "blur" },
  play: async ({ canvas }) => {
    await press(canvas);
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("textbox")).toBeVisible();
    await userEvent.tab();
    await waitFor(() => noField(canvas));
  },
};

export const ActivateOnClick: Story = {
  args: { activationMode: "click" },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(preview(canvas)).toHaveFocus();
    await expect(await press(canvas)).toBeVisible();
  },
};

export const ActivateOnDoubleClick: Story = {
  args: { activationMode: "dblclick" },
  play: async ({ canvas }) => {
    await userEvent.click(preview(canvas));
    await noField(canvas);
    await userEvent.dblClick(preview(canvas));
    await focusedField(canvas);
  },
};

export const KeepsTheSelection: Story = {
  args: { selectOnFocus: false },
  play: async ({ canvas }) => {
    const field = (await press(canvas)) as HTMLInputElement;
    await expect(field.selectionStart).toBe(field.selectionEnd);
  },
};

export const Placeholder: Story = {
  args: { defaultValue: "", placeholder: { edit: "Type a drink", preview: "No drink yet" } },
  play: async ({ canvas }) => {
    await expect(preview(canvas)).toHaveTextContent("No drink yet");
  },
};

export const Multiline: Story = {
  args: {
    autosize: true,
    defaultValue: "Green tea",
    maxRows: 4,
    minRows: 2,
    multiline: true,
    style: { width: "20rem" },
  },
  play: async ({ canvas }) => {
    const field = await press(canvas);
    const height = () => field.getBoundingClientRect().height;
    const rows = (count: number) => {
      const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(field);
      const line =
        Number.parseFloat(lineHeight) || Number.parseFloat(getComputedStyle(field).fontSize) * 1.2;
      return count * line + Number.parseFloat(paddingTop) + Number.parseFloat(paddingBottom);
    };
    const atRows = (count: number) =>
      waitFor(() => expect(Math.abs(height() - rows(count))).toBeLessThan(count * 2 + 2));
    await atRows(2);
    await userEvent.keyboard("1{Enter}2{Enter}3{Enter}4{Enter}5{Enter}6");
    await atRows(4);
    await userEvent.keyboard("{Control>}{Enter}{/Control}");
    await waitFor(() => expect(preview(canvas).textContent).toBe("1\n2\n3\n4\n5\n6"));
  },
};

export const FixedRows: Story = {
  args: { autosize: false, minRows: 3, multiline: true, style: { width: "20rem" } },
  play: async ({ canvas }) => {
    const field = await press(canvas);
    const before = field.getBoundingClientRect().height;
    await expect(field).toHaveAttribute("rows", "3");
    await userEvent.keyboard("1{Enter}2{Enter}3{Enter}4{Enter}5{Enter}6");
    await expect(field.getBoundingClientRect().height).toBe(before);
  },
};

export const InAForm: Story = {
  args: { maxLength: 5, name: "drink", required: true },
  render: (args) => (
    <form aria-label="Order">
      <Editable {...args} />
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole("form") as HTMLFormElement;
    await expect(new FormData(form).get("drink")).toBe("Green tea");
    const field = await press(canvas);
    await expect(field).toBeRequired();
    await userEvent.clear(field);
    await userEvent.keyboard("Lemonade{Enter}");
    await waitFor(() => expect(new FormData(form).get("drink")).toBe("Lemon"));
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(await press(canvas)).not.toBeRequired();
  },
};

export const HeldByTheApp: Story = {
  args: { editing: false, value: "Green tea" },
  render: (args) => {
    const [value, setValue] = createSignal(() => args.value ?? "");
    const [editing, setEditing] = createSignal(() => args.editing ?? false);
    return (
      <Editable
        {...args}
        value={value()}
        onChange={(next) => setValue(next.toUpperCase())}
        editing={editing()}
        onEditingChange={(next) => setEditing(next)}
      />
    );
  },
  play: async ({ canvas }) => {
    await expect(preview(canvas)).toHaveTextContent("Green tea");
    await press(canvas);
    await userEvent.keyboard("milk{Enter}");
    await waitFor(() => expect(preview(canvas)).toHaveTextContent("MILK"));
  },
};

export const KeptEditedByTheApp: Story = {
  args: { editing: true },
  play: async ({ canvas }) => {
    await focusedField(canvas);
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("textbox")).toBeVisible();
  },
};

export const FinalFocus: Story = {
  args: { finalFocusRef: () => document.querySelector<HTMLElement>("#next-drink") },
  render: (args) => (
    <div>
      <Editable {...args} />
      <button type="button" id="next-drink">
        Next
      </button>
    </div>
  ),
  play: async ({ canvas }) => {
    await press(canvas);
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(canvas.getByRole("button", { name: "Next" })).toHaveFocus());
  },
};

export const Disabled: Story = {
  args: { disabled: true, name: "drink" },
  play: async ({ canvas }) => {
    await expect(preview(canvas)).toHaveAttribute("aria-disabled", "true");
    await userEvent.tab();
    await noField(canvas);
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await userEvent.click(canvas.getByText("Green tea"));
    await noField(canvas);
  },
};

export const WithTriggers: Story = {
  args: { activationMode: "none", submitMode: "none" },
  render: (args) => (
    <Editable {...args}>
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control>
        <Editable.EditTrigger>Edit</Editable.EditTrigger>
        <Editable.SubmitTrigger>Save</Editable.SubmitTrigger>
        <Editable.CancelTrigger>Cancel</Editable.CancelTrigger>
      </Editable.Control>
    </Editable>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    await waitFor(() => expect(canvas.getByRole("textbox")).toHaveFocus());
    await userEvent.keyboard("Water");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(canvas.getByRole("button", { name: "Edit" })).toHaveFocus());
    await expect(canvas.getByText("Water")).toBeInTheDocument();
  },
};

export const WithController: Story = {
  render: (args) => {
    const drink = createEditable({ defaultValue: "Green tea" });
    return (
      <div>
        <Editable {...args} controller={drink} />
        <button type="button" disabled={drink.editing()} onClick={() => drink.setValue("Water")}>
          Reset
        </button>
      </div>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(canvas.getByText("Water")).toBeInTheDocument());
  },
};
