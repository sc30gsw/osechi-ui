import { Pagination, type PaginationControlProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { everyValueOf } from "#/every-value.tsx";
const meta = {
  component: Pagination.Control,
  argTypes: argTypesOf(Pagination.Control),
  args: { children: "7" },
  render: (args: PaginationControlProps) => (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Pagination.Control {...args} data-testid="target" />
    </Pagination.Root>
  ),
} satisfies ComponentMeta<typeof Pagination.Control>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const lookOf = (element: HTMLElement) => getComputedStyle(element);

export const Default: Story = {
  play: async ({ canvas }) => {
    const target = canvas.getByRole("button", { name: "7" });
    await expect(target).not.toHaveAttribute("aria-current");
    await expect(lookOf(target).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  },
};

export const Active: Story = {
  args: { active: true, style: { transition: "none" } },
  play: async ({ canvas }) => {
    const target = canvas.getByRole("button", { name: "7" });
    await expect(target).toHaveAttribute("aria-current", "page");
    await expect(lookOf(target).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const WithoutPadding: Story = {
  args: { withPadding: false, children: "Jump" },
  play: async ({ canvas }) => {
    await expect(lookOf(canvas.getByRole("button", { name: "Jump" })).paddingLeft).toBe("0px");
  },
};

const everyActive = everyValueOf(meta, "active");
export const EveryActive: Story = { ...everyActive, play: everyActive.play };

const everyPadding = everyValueOf(meta, "withPadding", { args: { children: "Jump" } });
export const EveryWithPadding: Story = { ...everyPadding, play: everyPadding.play };

const everyDisabled = everyValueOf(meta, "disabled");
export const EveryDisabled: Story = { ...everyDisabled, play: everyDisabled.play };
