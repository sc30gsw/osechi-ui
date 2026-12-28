import { Combobox } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Combobox.HiddenInput,
  argTypes: argTypesOf(Combobox.HiddenInput),
  args: { name: "fruit", value: "Lemon" },
  render: (args) => (
    <form aria-label="Order">
      <Combobox.HiddenInput {...args} />
      <p>The form submits the value.</p>
    </form>
  ),
} satisfies ComponentMeta<typeof Combobox.HiddenInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const submitted = (within: HTMLElement) => {
  const form = within.querySelector("form");
  return form === null ? undefined : new FormData(form).get("fruit");
};

export const OneValue: Story = {
  play: async ({ canvasElement }) => {
    await expect(submitted(canvasElement)).toBe("Lemon");
  },
};

export const AListOfValues: Story = {
  args: { value: ["Lemon", "Yuzu"], valuesDivider: " " },
  play: async ({ canvasElement }) => {
    await expect(submitted(canvasElement)).toBe("Lemon Yuzu");
  },
};

export const NoValue: Story = {
  args: { value: null },
  play: async ({ canvasElement }) => {
    await expect(submitted(canvasElement)).toBe("");
  },
};
