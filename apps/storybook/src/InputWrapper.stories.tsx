import { Input, InputWrapper } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputWrapper,
  argTypes: argTypesOf(InputWrapper),
  args: { label: "Email" },
  render: (args) => <InputWrapper {...args}>{args.children ?? <Input />}</InputWrapper>,
} satisfies ComponentMeta<typeof InputWrapper>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
  },
};

export const Described: Story = {
  args: { description: "We keep it private" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "We keep it private",
    );
  },
};

export const WithError: Story = {
  args: { error: "Enter an address" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "Enter an address",
    );
  },
};

export const WithSuccess: Story = {
  args: { success: "Looks good" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAccessibleDescription(
      "Looks good",
    );
  },
};

export const Required: Story = {
  args: { required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const NotRequired: Story = {
  args: { required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const WithAsterisk: Story = {
  args: { withAsterisk: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const WithoutAsterisk: Story = {
  args: { required: true, withAsterisk: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const LabelElement: Story = {
  args: { labelElement: "label" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("LABEL");
  },
};

export const LabelAsDiv: Story = {
  args: { labelElement: "div" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email").tagName).toBe("DIV");
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeInTheDocument();
  },
};

export const InWrapperOrder: Story = {
  args: { description: "We keep it private", inputWrapperOrder: ["input", "description", "label"] },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    const label = canvas.getByText("Email");
    await expect(input.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(
      0,
    );
  },
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId("container");
    await expect(within(container).getByRole("textbox", { name: "Email" })).toBeInTheDocument();
  },
};

export const Sized: Story = {
  args: { size: "lg", description: "We keep it private" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email")).toHaveAttribute("data-size", "lg");
  },
};

export const AroundItsChildren: Story = {
  args: { children: "Any field goes here" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Any field goes here")).toBeInTheDocument();
  },
};
