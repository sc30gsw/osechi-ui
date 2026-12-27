import { Radio, Stack } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { fieldStoriesOf } from "#/input-plays.ts";

const meta = {
  component: Radio.Group,
  argTypes: argTypesOf(Radio.Group),
  args: { label: "City to visit", defaultValue: "Osaka" },
  render: (args) => (
    <Radio.Group {...args}>
      <Stack>
        <Radio label="Tokyo" value="Tokyo" />
        <Radio label="Osaka" value="Osaka" />
        <Radio label="Kyoto" value="Kyoto" />
      </Stack>
    </Radio.Group>
  ),
} satisfies ComponentMeta<typeof Radio.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

const fieldStories = fieldStoriesOf("radiogroup");

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("radiogroup", { name: "City to visit" })).toBeVisible();
    await userEvent.click(canvas.getByRole("radio", { name: "Tokyo" }));
    await expect(args.onChange).toHaveBeenCalledWith("Tokyo");
    await expect(canvas.getByRole("radio", { name: "Tokyo" })).toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { value: "Kyoto" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radio", { name: "Kyoto" })).toBeChecked();
    await expect(canvas.getByRole("radio", { name: "Osaka" })).not.toBeChecked();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    for (const radio of canvas.getAllByRole("radio")) await expect(radio).toBeDisabled();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Tokyo" }));
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const WithMessages: Story = {
  args: { description: "For one night", error: "Choose a city" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radiogroup")).toHaveAccessibleDescription(
      "Choose a city For one night",
    );
  },
};

export const WithSuccess: Story = {
  args: { success: "A fine trip", withAsterisk: true, size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("A fine trip")).toBeVisible();
  },
};

export const NothingChosen: Story = {
  args: { value: null, onChange: fn() },
  play: async ({ args, canvas }) => {
    const tokyo = canvas.getByRole("radio", { name: "Tokyo" });
    await userEvent.click(tokyo);
    await expect(args.onChange).toHaveBeenCalledWith("Tokyo");
    await waitFor(() => expect(tokyo).not.toBeChecked());
  },
};

export const ByTheArrowKeys: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("radio", { name: "Kyoto" }));
    await userEvent.keyboard("{ArrowUp}");
    await expect(canvas.getByRole("radio", { name: "Osaka" })).toBeChecked();
  },
};

export const InAForm: Story = {
  args: { name: "city", wrapperProps: { title: "The root" } },
  render: (args) => (
    <form data-testid="form">
      <Radio.Group {...args}>
        <Radio label="Osaka" value="Osaka" />
      </Radio.Group>
    </form>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect([...new FormData(form)]).toEqual([["city", "Osaka"]]);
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

export const Required: Story = { ...fieldStories.Required, play: fieldStories.Required.play };

export const NotRequired: Story = {
  ...fieldStories.NotRequired,
  play: fieldStories.NotRequired.play,
};

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const InAContainer: Story = {
  args: { inputContainer: (radios) => <div data-testid="container">{radios}</div> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(canvas.getByRole("radiogroup"));
  },
};

export const NamedByItsId: Story = {
  args: { id: "city" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("radiogroup", { name: "City to visit" })).toHaveAttribute(
      "id",
      "city",
    );
  },
};

export const WithEverySwitchOff: Story = {
  args: { disabled: false, readOnly: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const tokyo = canvas.getByRole("radio", { name: "Tokyo" });
    await expect(tokyo).toBeEnabled();
    await userEvent.click(tokyo);
    await expect(args.onChange).toHaveBeenCalledWith("Tokyo");
  },
};
