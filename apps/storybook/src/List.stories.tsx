import { Box, List, type ListProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const dot = (color: string, sign: string) => (
  <Box
    aria-hidden="true"
    bg={color}
    bdrs="50%"
    c="white"
    fz={14}
    h={24}
    lh="24px"
    ta="center"
    w={24}
  >
    {sign}
  </Box>
);

const done = () => dot("#115e59", "✓");

const meta = {
  component: List,
  argTypes: argTypesOf(List),
  args: { spacing: "xs" },
  render: (args: ListProps) => (
    <List {...args} data-testid="list">
      <List.Item data-testid="first">Fill the tray with soil</List.Item>
      <List.Item data-testid="second">
        Sow the seeds
        <List withPadding data-testid="inner">
          <List.Item>Basil in the first row</List.Item>
          <List.Item>Mint in the second</List.Item>
        </List>
      </List.Item>
      <List.Item>Water them twice a day</List.Item>
    </List>
  ),
} satisfies ComponentMeta<typeof List>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const list = canvas.getByTestId("list");
    await expect(list.localName).toBe("ul");
    await expect(getComputedStyle(list).listStyleType).toBe("disc");
    await expect(getComputedStyle(canvas.getByTestId("inner")).listStyleType).toBe("circle");
    await expect(getComputedStyle(canvas.getByTestId("second")).marginTop).toBe("8px");
  },
};

export const Ordered: Story = {
  args: { type: "ordered" },
  play: async ({ canvas }) => {
    const list = canvas.getByTestId("list");
    await expect(list.localName).toBe("ol");
    await expect(getComputedStyle(list).listStyleType).toBe("decimal");
  },
};

export const StartsAtFive: Story = {
  args: { type: "ordered", start: 5 },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("list")).toHaveAttribute("start", "5");
  },
};

export const Reversed: Story = {
  args: { type: "ordered", reversed: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("list")).toHaveAttribute("reversed");
  },
};

export const ListStyleType: Story = {
  args: { type: "ordered", listStyleType: "upper-alpha" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("first")).listStyleType).toBe("upper-alpha");
  },
};

export const Spacing: Story = {
  args: { spacing: "lg" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("first")).marginTop).toBe("0px");
    await expect(getComputedStyle(canvas.getByTestId("second")).marginTop).toBe("20px");
    await expect(getComputedStyle(canvas.getByTestId("inner")).marginTop).toBe("20px");
  },
};

export const Size: Story = {
  args: { size: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("first")).fontSize).toBe("20px");
  },
};

export const WithPadding: Story = {
  args: { withPadding: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("list")).paddingLeft).toBe("40px");
  },
};

const iconOf = (item: HTMLElement) => item.querySelector('[aria-hidden="true"]')?.textContent;

export const Icons: Story = {
  args: { icon: done },
  render: (args: ListProps) => (
    <List {...args}>
      <List.Item data-testid="first">Fill the tray with soil</List.Item>
      <List.Item data-testid="second">Sow the seeds</List.Item>
      <List.Item data-testid="third" icon={dot("#92400e", "…")}>
        Wait for the first leaves
      </List.Item>
    </List>
  ),
  play: async ({ canvas }) => {
    const icons = ["first", "second", "third"].map((id) => iconOf(canvas.getByTestId(id)));
    await expect(icons).toEqual(["✓", "✓", "…"]);
    await expect(getComputedStyle(canvas.getByTestId("first")).listStyleType).toBe("none");
  },
};

export const Center: Story = {
  ...Icons,
  args: { icon: done, center: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("first")).lineHeight).toBe("16px");
  },
};

const everyType = everyValueOf(meta, "type");
export const EveryType: Story = { ...everyType, play: everyType.play };

const everyWithPadding = everyValueOf(meta, "withPadding");
export const EveryWithPadding: Story = { ...everyWithPadding, play: everyWithPadding.play };

const everyReversed = everyValueOf(meta, "reversed", {
  args: { type: "ordered" },
  observe: {
    name: "the way its numbers run",
    of: (container) => [[container.querySelector("ol")?.reversed ? "down" : "up"]],
  },
});
export const EveryReversed: Story = { ...everyReversed, play: everyReversed.play };

const everyCenter = everyValueOf(meta, "center", { args: { icon: done } });
export const EveryCenter: Story = { ...everyCenter, play: everyCenter.play };
