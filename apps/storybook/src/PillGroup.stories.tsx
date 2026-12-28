import { Pill, PillGroup } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: PillGroup,
  argTypes: argTypesOf(PillGroup),
  args: { "aria-label": "In the box", role: "group" },
  render: (args) => (
    <Pill.Group {...args}>
      <Pill>Green tea</Pill>
      <Pill withRemoveButton>Rice cakes</Pill>
      <Pill withRemoveButton>Seaweed</Pill>
    </Pill.Group>
  ),
} satisfies ComponentMeta<typeof PillGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group");
    await expect(getComputedStyle(group).columnGap).toBe("8px");
    await expect(group.querySelectorAll("[data-disabled]")).toHaveLength(0);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    for (const label of ["Green tea", "Rice cakes", "Seaweed"]) {
      await expect(canvas.getByText(label).parentElement).toHaveAttribute("data-disabled");
    }
  },
};

export const SizeAndGap: Story = {
  args: { size: "lg", gap: 24 },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group");
    await expect(getComputedStyle(group).columnGap).toBe("24px");
    await expect(group.firstElementChild?.getBoundingClientRect().height).toBe(28);
  },
};

export const OnOneLine: Story = {
  args: { wrap: false, maw: 180 },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group");
    const tops = [...group.children].map((pill) => pill.getBoundingClientRect().top);
    await expect(new Set(tops).size).toBe(1);
    await expect(group.scrollWidth).toBe(180);
  },
};

export const OnSeveralLines: Story = {
  args: { wrap: true, maw: 180 },
  play: async ({ canvas }) => {
    const tops = [...canvas.getByRole("group").children].map(
      (pill) => pill.getBoundingClientRect().top,
    );
    await expect(new Set(tops).size).toBeGreaterThan(1);
  },
};

const everyWrap = everyValueOf(meta, "wrap");
export const EveryWrap: Story = { ...everyWrap, play: everyWrap.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };
