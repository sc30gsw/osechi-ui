import { Pill, PillsInput, PillsInputField } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: PillsInputField,
  argTypes: argTypesOf(PillsInputField),
  args: { placeholder: "Add a taste" },
  render: (args) => (
    <PillsInput label="Tastes">
      <Pill.Group disabled={args.disabled}>
        <Pill>Dashi</Pill>
        <PillsInput.Field {...args} />
      </Pill.Group>
    </PillsInput>
  ),
} satisfies ComponentMeta<typeof PillsInputField>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const isShown = (field: HTMLElement) => getComputedStyle(field).opacity === "1";

export const Visible: Story = {
  args: { type: "visible" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Tastes" });
    await expect(isShown(field)).toBe(true);
    await userEvent.type(field, "Miso");
    await expect(field).toHaveValue("Miso");
  },
};

export const ShownWhileItHasFocus: Story = {
  args: { type: "auto" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox");
    await expect(isShown(field)).toBe(false);
    await userEvent.click(canvas.getByText("Dashi"));
    await expect(field).toHaveFocus();
    await expect(isShown(field)).toBe(true);
  },
};

export const Hidden: Story = {
  args: { type: "hidden" },
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox");
    await userEvent.click(canvas.getByText("Dashi"));
    await expect(field).toHaveFocus();
    await expect(isShown(field)).toBe(false);
  },
};

export const Pointer: Story = {
  args: { pointer: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("textbox")).cursor).toBe("pointer");
  },
};

export const NotPointer: Story = {
  args: { pointer: false },
  play: async ({ canvas }) => {
    await expect(["auto", "text"]).toContain(getComputedStyle(canvas.getByRole("textbox")).cursor);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeEnabled();
  },
};
