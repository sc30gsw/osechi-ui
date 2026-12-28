import { Button, Fieldset, type FieldsetProps, TextInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Fieldset,
  argTypes: argTypesOf(Fieldset),
  args: { legend: "Delivery address" },
  render: (args: FieldsetProps) => (
    <Fieldset {...args}>
      <TextInput label="Street" defaultValue="1 Main Street" />
      <TextInput label="City" defaultValue="Kyoto" mt="md" />
      <Button mt="md">Look up</Button>
    </Fieldset>
  ),
} satisfies ComponentMeta<typeof Fieldset>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Delivery address" })).toHaveAttribute(
      "data-variant",
      "default",
    );
    await expect(canvas.getByRole("textbox", { name: "Street" })).toBeEnabled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group", { name: "Delivery address" })).toBeDisabled();
    for (const name of ["Street", "City"]) {
      await expect(canvas.getByRole("textbox", { name })).toBeDisabled();
    }
    await expect(canvas.getByRole("button", { name: "Look up" })).toBeDisabled();
  },
};

export const Filled: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("group")).toHaveAttribute("data-variant", "filled");
  },
};

export const Unstyled: Story = {
  args: { variant: "unstyled" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("group")).borderTopWidth).toBe("0px");
  },
};

export const LegendOnTheBorder: Story = {
  args: { legendPlacement: "border" },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Delivery address" });
    await expect(group).toHaveAttribute("data-legend-placement", "border");
    await expect(canvas.getByText("Delivery address").getBoundingClientRect().top).toBe(
      group.getBoundingClientRect().top,
    );
  },
};

export const Radius: Story = {
  args: { radius: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("group")).borderTopLeftRadius).toBe("12px");
  },
};

export const WithoutALegend: Story = {
  args: { legend: undefined, "aria-label": "Address" },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Address" });
    await expect(group.querySelector("legend")).toBeNull();
  },
};

export const EveryVariant: Story = {
  ...everyValueOf(meta, "variant"),
  play: everyValueOf(meta, "variant").play,
};

export const EveryLegendPlacement: Story = {
  ...everyValueOf(meta, "legendPlacement"),
  play: everyValueOf(meta, "legendPlacement").play,
};
