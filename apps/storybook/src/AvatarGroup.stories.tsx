import { Avatar, type AvatarGroupProps } from "@osechi/core";
import { For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const photo =
  "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22160%22%20height%3D%22160%22%3E%3Crect%20width%3D%22160%22%20height%3D%22160%22%20fill%3D%22%23ffe3e3%22%2F%3E%3Cpath%20d%3D%22M28%20160c4-34%2024-50%2052-50s48%2016%2052%2050Z%22%20fill%3D%22%232b8a3e%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%2270%22%20r%3D%2240%22%20fill%3D%22%235c3a21%22%2F%3E%3Ccircle%20cx%3D%2280%22%20cy%3D%2278%22%20r%3D%2229%22%20fill%3D%22%23ffd8a8%22%2F%3E%3Ccircle%20cx%3D%2270%22%20cy%3D%2276%22%20r%3D%223%22%20fill%3D%22%23343a40%22%2F%3E%3Ccircle%20cx%3D%2290%22%20cy%3D%2276%22%20r%3D%223%22%20fill%3D%22%23343a40%22%2F%3E%3Cpath%20d%3D%22M70%2090q10%208%2020%200%22%20fill%3D%22none%22%20stroke%3D%22%23343a40%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E";

const meta = {
  component: Avatar.Group,
  argTypes: argTypesOf(Avatar.Group),
  args: {},
  render: (args: AvatarGroupProps) => (
    <Avatar.Group {...args}>
      <Avatar src={photo} alt="Grace Hopper" />
      <Avatar name="Ada Lovelace" color="initials" />
      <Avatar name="Mina Sato" color="initials" />
      <Avatar>+5</Avatar>
    </Avatar.Group>
  ),
} satisfies ComponentMeta<typeof Avatar.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

const leftOf = (element: HTMLElement) =>
  element.closest("[data-within-group]")?.getBoundingClientRect().left ?? Number.NaN;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const step = leftOf(canvas.getByText("AL")) - leftOf(canvas.getByRole("img"));
    await expect(step).toBe(32);
  },
};

export const Spacing: Story = {
  args: { spacing: "lg" },
  play: async ({ canvas }) => {
    await expect(leftOf(canvas.getByText("MS")) - leftOf(canvas.getByText("AL"))).toBe(20);
  },
};

const people = ["John Mol", "Eve Stone", "Omar Diaz", "Ada Lovelace", "Mina Sato"];

const crowd = (args: AvatarGroupProps) => (
  <Avatar.Group {...args}>
    <For each={people}>{(name) => <Avatar name={name} color="initials" />}</For>
  </Avatar.Group>
);

export const Max: Story = {
  args: { max: 3 },
  render: crowd,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("OD")).toBeVisible();
    await expect(canvas.queryByText("AL")).toBeNull();
    await expect(canvas.getByText("+2")).toBeVisible();
  },
};

export const Total: Story = {
  args: { max: 3, total: 128 },
  render: crowd,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("+125")).toBeVisible();
  },
};

export const RenderOverflow: Story = {
  args: { max: 3, renderOverflow: (count) => <Avatar color="teal">{`${count}…`}</Avatar> },
  render: crowd,
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2…").parentElement).toHaveAttribute("data-within-group");
  },
};

const everyUnstyled = everyValueOf(meta, "unstyled");
export const EveryUnstyled: Story = { ...everyUnstyled, play: everyUnstyled.play };
