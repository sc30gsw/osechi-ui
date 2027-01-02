import { Button, Stack, Stat } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { expect, userEvent } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stat,
  argTypes: argTypesOf(Stat),
  args: { label: "Revenue", value: 1340.5, prefix: "$", thousandSeparator: true, diff: 4.1 },
} satisfies ComponentMeta<typeof Stat>;

export default meta;

type Story = ComponentStory<typeof meta>;

const textOf = (canvasElement: Element, part: string) =>
  canvasElement.querySelector(`.osechi-Stat-${part}`)?.textContent;

export const Configurator: Story = configuratorOf(meta);

const diffOf = (canvasElement: Element) => canvasElement.querySelector(".osechi-Stat-diff");

export const Default: Story = {
  args: { animate: false, loading: false, positiveDirection: "up", withDiffIcon: true },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Revenue")).toBeVisible();
    await expect(textOf(canvasElement, "value")).toBe("$1,340.5");
    await expect(textOf(canvasElement, "diff")).toBe("+4.1% increase");
    await expect(diffOf(canvasElement)).toHaveAttribute("data-sentiment", "positive");
    await expect(diffOf(canvasElement)?.querySelector("svg")).not.toBeNull();
    await expect(canvas.queryByRole("img")).toBeNull();
    await expect(canvasElement.querySelector("[aria-busy]")).toBeNull();
  },
};

export const Decimals: Story = {
  args: { decimalScale: 2, fixedDecimalScale: true, decimalSeparator: ",", thousandSeparator: "." },
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "value")).toBe("$1.340,50");
  },
};

export const DecimalsAsGiven: Story = {
  args: { decimalScale: 2, fixedDecimalScale: false },
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "value")).toBe("$1,340.5");
  },
};

export const Suffix: Story = {
  args: { label: "Conversion", value: 4.28, prefix: undefined, suffix: "%" },
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "value")).toBe("4.28%");
  },
};

export const LessIsBetter: Story = {
  args: { label: "Errors", value: 12, prefix: undefined, diff: -8.2, positiveDirection: "down" },
  play: async ({ canvasElement }) => {
    await expect(diffOf(canvasElement)).toHaveAttribute("data-sentiment", "positive");
  },
};

export const NeitherIsBetter: Story = {
  args: { label: "Visits", positiveDirection: "none" },
  play: async ({ canvasElement }) => {
    await expect(diffOf(canvasElement)).toHaveAttribute("data-sentiment", "neutral");
  },
};

export const OwnWords: Story = {
  args: {
    diffFormatter: (diff) => `${diff} points`,
    diffLabels: { increase: "more than last week" },
    formatter: (value) => `about ${value}`,
    withDiffIcon: false,
  },
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "value")).toBe("$about 1340.5");
    await expect(textOf(canvasElement, "diff")).toBe("4.1 points more than last week");
    await expect(diffOf(canvasElement)?.querySelector("svg")).toBeNull();
  },
};

export const WithIcon: Story = {
  args: { icon: "★" },
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "icon")).toBe("★");
  },
};

export const Colored: Story = {
  args: { color: "blue" },
  play: async ({ canvas, canvasElement }) => {
    const value = canvasElement.querySelector(".osechi-Stat-value");
    if (value === null) throw new Error("no value");
    await expect(getComputedStyle(value).color).not.toBe(
      getComputedStyle(canvas.getByText("Revenue")).color,
    );
  },
};

export const Animated: Story = {
  args: { animate: true, animationDuration: 900 },
  render: (args) => {
    const [value, setValue] = createSignal(985);
    return (
      <Stack>
        <Stat {...args} value={value()} />
        <Button onClick={() => setValue((now) => now + 25)}>Pay in 25</Button>
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("img", { name: "985" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Pay in 25" }));
    await expect(canvas.getByRole("img", { name: "1,010" })).toBeVisible();
  },
};

export const Loading: Story = {
  args: { loading: true, suffix: "USD" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".osechi-Stat-root")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await expect(textOf(canvasElement, "diff")).toBeUndefined();
  },
};

export const OwnLayout: Story = {
  render: (args) => (
    <Stat {...args}>
      <Stat.Label>Revenue</Stat.Label>
      <Stat.Diff value={12.4} />
      <Stat.Value prefix="$">1,340.50</Stat.Value>
      <Stat.Icon>★</Stat.Icon>
    </Stat>
  ),
  play: async ({ canvasElement }) => {
    await expect(textOf(canvasElement, "root")).toBe("★Revenue+12.4% increase$1,340.50");
  },
};

const sizes = ["xs", "sm", "md", "lg", "xl", 28] as const;

export const Sizes: Story = {
  render: (args) => (
    <Stack>
      <For each={sizes}>{(size) => <Stat {...args} size={size} />}</For>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const values = [...canvasElement.querySelectorAll(".osechi-Stat-value")];
    await expect(values.map((value) => getComputedStyle(value).fontSize)).toEqual([
      "20px",
      "24px",
      "30px",
      "36px",
      "44px",
      "28px",
    ]);
  },
};

const everyPositiveDirection = everyValueOf(meta, "positiveDirection", {
  observe: {
    name: "what the change means",
    of: (container) => [
      [container.querySelector(".osechi-Stat-diff")?.getAttribute("data-sentiment") ?? "none"],
    ],
  },
});

export const EveryPositiveDirection: Story = {
  ...everyPositiveDirection,
  play: everyPositiveDirection.play,
};
