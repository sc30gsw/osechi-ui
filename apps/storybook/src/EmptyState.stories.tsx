import { Button, EmptyState, type EmptyStateProps } from "@osechi/core";
import { expect } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const rootOf = `.${EmptyState.classes.root}`;

const meta = {
  component: EmptyState,
  argTypes: argTypesOf(EmptyState),
  args: { title: "No orders", description: "Your orders appear here." },
  render: (args: EmptyStateProps) => (
    <EmptyState
      icon={
        <svg
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" />
        </svg>
      }
      {...args}
    >
      {args.children ?? (
        <EmptyState.Actions>
          <Button>Refresh</Button>
        </EmptyState.Actions>
      )}
    </EmptyState>
  ),
} satisfies ComponentMeta<typeof EmptyState>;

export default meta;

type Story = ComponentStory<typeof meta>;

const configuratorArgs = { icon: "☕" };

export const Configurator: Story = {
  ...configuratorOf({ ...meta, args: { ...meta.args, ...configuratorArgs } }),
  args: configuratorArgs,
};

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No orders")).toBeVisible();
    await expect(canvas.getByText("Your orders appear here.")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Refresh" })).toBeVisible();
  },
};

export const WithIndicatorBackground: Story = {
  args: { withIndicatorBackground: true },
  play: async ({ canvasElement }) => {
    const indicator = canvasElement.querySelector(`.${EmptyState.classes.indicator}`);
    if (indicator === null) throw new Error("the empty state has no icon");
    await expect(getComputedStyle(indicator).width).toBe("96px");
  },
};

export const Coloured: Story = {
  args: { variant: "light", color: "teal" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(rootOf)).toHaveAttribute("data-variant", "light");
  },
};

export const Composed: Story = {
  render: (args: EmptyStateProps) => (
    <EmptyState size={args.size} align={args.align} variant={args.variant} color={args.color}>
      <EmptyState.Indicator>☕</EmptyState.Indicator>
      <EmptyState.Title order={3}>No tea left</EmptyState.Title>
      <EmptyState.Description>The next box comes on Monday.</EmptyState.Description>
      <EmptyState.Actions>
        <Button>Remind me</Button>
      </EmptyState.Actions>
    </EmptyState>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { level: 3 })).toHaveTextContent("No tea left");
    await expect(canvas.getByRole("button", { name: "Remind me" })).toBeVisible();
  },
};

export const Large: Story = {
  args: { size: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("No orders")).fontSize).toBe("24px");
  },
};

const everyAlign = everyValueOf(meta, "align", {
  observe: {
    name: "the direction",
    of: (container) => {
      const root = container.querySelector(rootOf);
      return [[root === null ? "none" : getComputedStyle(root).flexDirection]];
    },
  },
});

export const EveryAlign: Story = { ...everyAlign, play: everyAlign.play };

const everyVariant = everyValueOf(meta, "variant", {
  observe: {
    name: "the background of the icon",
    of: (container) => {
      const root = container.querySelector(rootOf);
      return [
        [root === null ? "none" : getComputedStyle(root.firstElementChild ?? root).backgroundColor],
      ];
    },
  },
});

export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyIndicatorBackground = everyValueOf(meta, "withIndicatorBackground");

export const EveryWithIndicatorBackground: Story = {
  ...everyIndicatorBackground,
  play: everyIndicatorBackground.play,
};
