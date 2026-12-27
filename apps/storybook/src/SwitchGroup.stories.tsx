import { Switch, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { fieldStoriesOf } from "#/input-plays.ts";

const meta = {
  component: Switch.Group,
  argTypes: argTypesOf(Switch.Group),
  args: { label: "Cities to visit", defaultValue: ["Osaka"] },
  render: (args) => (
    <Switch.Group {...args}>
      <Stack>
        <Switch label="Tokyo" value="Tokyo" />
        <Switch label="Osaka" value="Osaka" />
        <Switch label="Kyoto" value="Kyoto" />
      </Stack>
    </Switch.Group>
  ),
} satisfies ComponentMeta<typeof Switch.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

const fieldStories = fieldStoriesOf("group");

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("group", { name: "Cities to visit" })).toBeVisible();
    await userEvent.click(canvas.getByRole("switch", { name: "Tokyo" }));
    await expect(args.onChange).toHaveBeenCalledWith(["Osaka", "Tokyo"]);
    await expect(canvas.getByRole("switch", { name: "Tokyo" })).toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { value: ["Kyoto"] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("switch", { name: "Kyoto" })).toBeChecked();
    await expect(canvas.getByRole("switch", { name: "Osaka" })).not.toBeChecked();
  },
};

export const TwoAtMost: Story = {
  args: { maxSelectedValues: 2 },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("switch", { name: "Tokyo" }));
    await expect(canvas.getByRole("switch", { name: "Kyoto" })).toBeDisabled();
    await expect(canvas.getByRole("switch", { name: "Osaka" })).toBeEnabled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    for (const each of canvas.getAllByRole("switch")) await expect(each).toBeDisabled();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("switch", { name: "Tokyo" }));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const WithMessages: Story = {
  args: { description: "In the order you choose them", error: "Choose one more" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group")).toHaveAccessibleDescription(
      "Choose one more In the order you choose them",
    );
  },
};

export const WithSuccess: Story = {
  args: { success: "A fine trip", withAsterisk: true, size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A fine trip")).toBeVisible();
  },
};

export const InAForm: Story = {
  args: {
    name: "cities",
    defaultValue: ["Osaka", "Kyoto"],
    hiddenInputValuesSeparator: "|",
    hiddenInputProps: { title: "The hidden input" },
    wrapperProps: { title: "The root" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("The hidden input")).toHaveValue("Osaka|Kyoto");
    await expect(canvas.getByTitle("The root")).toBeVisible();
  },
};

export const WithAsterisk: Story = {
  ...fieldStories.WithAsterisk,
  play: fieldStories.WithAsterisk.play,
};

export const WithoutAsterisk: Story = {
  ...fieldStories.WithoutAsterisk,
  play: fieldStories.WithoutAsterisk.play,
};

export const LabelElement: Story = {
  ...fieldStories.LabelElement,
  play: fieldStories.LabelElement.play,
};

export const LabelAsDiv: Story = { ...fieldStories.LabelAsDiv, play: fieldStories.LabelAsDiv.play };

export const PropsOfTheLabelAndTheDescription: Story = {
  ...fieldStories.PropsOfTheLabelAndTheDescription,
  play: fieldStories.PropsOfTheLabelAndTheDescription.play,
};

export const PropsOfTheError: Story = {
  ...fieldStories.PropsOfTheError,
  play: fieldStories.PropsOfTheError.play,
};

export const PropsOfTheSuccess: Story = {
  ...fieldStories.PropsOfTheSuccess,
  play: fieldStories.PropsOfTheSuccess.play,
};

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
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

export const InAContainer: Story = {
  args: { inputContainer: (switches) => <div data-testid="container">{switches}</div> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(canvas.getByRole("group"));
  },
};

export const NamedByItsId: Story = {
  args: { id: "cities" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Cities to visit" })).toHaveAttribute(
      "id",
      "cities",
    );
  },
};

export const WithEverySwitchOff: Story = {
  args: { disabled: false, readOnly: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const tokyo = canvas.getByRole("switch", { name: "Tokyo" });
    await expect(tokyo).toBeEnabled();
    await userEvent.click(tokyo);
    await expect(args.onChange).toHaveBeenCalledWith(["Osaka", "Tokyo"]);
  },
};
