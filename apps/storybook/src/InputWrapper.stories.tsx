import { Button, Input, InputWrapper } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import {
  inAContainer,
  inWrapperOrder,
  propsOfTheLabelAndTheDescription,
  propsOfTheMessage,
} from "#/input-plays.ts";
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

export const NamesItsInput: Story = {
  args: { id: "email", description: "We keep it private" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("id", "email");
    await expect(canvasElement.querySelectorAll('[id="email"]')).toHaveLength(1);
  },
};

export const PropsOfTheLabelAndTheDescription: Story = {
  ...propsOfTheLabelAndTheDescription,
  play: propsOfTheLabelAndTheDescription.play,
};

export const PropsOfTheError: Story = {
  ...propsOfTheMessage("error"),
  play: propsOfTheMessage("error").play,
};

export const PropsOfTheSuccess: Story = {
  ...propsOfTheMessage("success"),
  play: propsOfTheMessage("success").play,
};

export const InWrapperOrder: Story = {
  args: { description: "We keep it private", inputWrapperOrder: ["input", "description", "label"] },
  play: inWrapperOrder("Email"),
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: inAContainer,
};

export const WithBlockChildren: Story = {
  args: {
    label: "Sizes",
    labelElement: "div",
    description: "Every size costs the same",
    withBlockChildren: true,
  },
  render: (args) => (
    <InputWrapper {...args}>
      <Button variant="default">Small</Button> <Button variant="default">Large</Button>
    </InputWrapper>
  ),
  play: async ({ canvas }) => {
    const [small, large] = canvas.getAllByRole("button");
    await expect(small.parentElement).toHaveClass("osechi-InputWrapper-childrenWrapper");
    await expect(large.getBoundingClientRect().top).toBe(small.getBoundingClientRect().top);
  },
};

export const Sized: Story = {
  args: { size: "lg", description: "We keep it private" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email")).toHaveAttribute("data-size", "lg");
  },
};

export const AroundItsChildren: Story = {
  args: { children: "Any field goes here", withBlockChildren: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Any field goes here")).toHaveClass("osechi-InputWrapper-root");
  },
};
