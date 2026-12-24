import { Checkbox, CheckIcon } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Checkbox.Indicator,
  argTypes: argTypesOf(Checkbox.Indicator),
  args: { checked: true, "data-testid": "indicator" },
} satisfies ComponentMeta<typeof Checkbox.Indicator>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).toHaveAttribute("data-checked");
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

export const NotChecked: Story = {
  args: { checked: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).not.toHaveAttribute("data-checked");
  },
};

export const PartlyChecked: Story = {
  args: { checked: false, indeterminate: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator").querySelector("path")).toHaveAttribute(
      "d",
      "M2 5h8",
    );
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).toHaveAttribute("data-disabled");
  },
};

export const Outline: Story = { args: { variant: "outline", color: "teal", size: "lg" } };

export const Light: Story = { args: { variant: "light", radius: "xl", size: "xl" } };

export const ColourOfTheIcon: Story = {
  args: { color: "yellow", iconColor: "red", autoContrast: false },
};

export const OwnIcon: Story = {
  args: {
    icon: (props) => <CheckIcon width={props.width} height={props.height} data-testid="own" />,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("own")).toBeVisible();
  },
};
