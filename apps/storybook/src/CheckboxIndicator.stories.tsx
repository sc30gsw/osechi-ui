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

const white = "rgb(255, 255, 255)";

function looksAs(variant: "filled" | "outline" | "light"): NonNullable<Story["play"]> {
  return async ({ canvas }) => {
    await expect(canvas.getByTestId("indicator")).toHaveAttribute("data-variant", variant);
  };
}

function colourOfTheIcon(indicator: HTMLElement): string {
  return getComputedStyle(indicator.firstElementChild as Element).color;
}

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

export const WithEverySwitchOff: Story = {
  args: { indeterminate: false, disabled: false },
  play: async ({ canvas }) => {
    const indicator = canvas.getByTestId("indicator");
    await expect(indicator).not.toHaveAttribute("data-disabled");
    await expect(indicator.querySelector("path")).not.toHaveAttribute("d", "M2 5h8");
  },
};

export const Filled: Story = { args: { variant: "filled" }, play: looksAs("filled") };

export const Outline: Story = {
  args: { variant: "outline", color: "teal", size: "lg" },
  play: looksAs("outline"),
};

export const Light: Story = {
  args: { variant: "light", radius: "xl", size: "xl" },
  play: looksAs("light"),
};

export const ContrastingIcon: Story = {
  args: { color: "yellow", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByTestId("indicator"))).not.toBe(white);
  },
};

export const WhiteIcon: Story = {
  args: { color: "yellow", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByTestId("indicator"))).toBe(white);
  },
};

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
