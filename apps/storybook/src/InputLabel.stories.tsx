import { InputLabel } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputLabel,
  argTypes: argTypesOf(InputLabel),
  args: { children: "Email" },
} satisfies ComponentMeta<typeof InputLabel>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("LABEL");
  },
};

export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toHaveAttribute("aria-hidden", "true");
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const Sized: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email")).toHaveAttribute("data-size", "lg");
  },
};

export const OfSeveralInputs: Story = {
  args: { labelElement: "div" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("DIV");
  },
};

export const OfOneInput: Story = {
  args: { labelElement: "label" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("LABEL");
  },
};

export const AsADiv: Story = {
  render: () => <InputLabel component="div">Email</InputLabel>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("DIV");
  },
};

export const RenderedAsASpan: Story = {
  render: () => <InputLabel renderRoot={(root) => <span {...root} />}>Email</InputLabel>,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("SPAN");
  },
};
