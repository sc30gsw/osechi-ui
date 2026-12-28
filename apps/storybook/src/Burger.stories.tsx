import { Burger, type BurgerProps, VisuallyHidden } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import { clickedOnceWith } from "#/story-plays.ts";

const meta = {
  component: Burger,
  argTypes: argTypesOf(Burger),
  args: { "aria-label": "Menu", onClick: fn() },
} satisfies ComponentMeta<typeof Burger>;

export default meta;

type Story = ComponentStory<typeof meta>;

const linesOf = (button: HTMLElement) => {
  const lines = button.querySelector(".osechi-Burger-burger");
  if (lines === null) throw new Error("the Burger draws no lines");
  return lines;
};

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: clickedOnceWith("Menu", { type: "button" }),
};

export const Toggled: Story = {
  render: (args: BurgerProps) => {
    const [opened, setOpened] = createSignal(false);
    return <Burger {...args} opened={opened()} onClick={() => setOpened((was) => !was)} />;
  },
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole("button", { name: "Menu" });
    await expect(linesOf(button)).not.toHaveAttribute("data-opened");
    await userEvent.click(button);
    await expect(linesOf(button)).toHaveAttribute("data-opened");
  },
};

export const Opened: Story = {
  args: { opened: true },
  play: async ({ canvas }) => {
    await expect(linesOf(canvas.getByRole("button", { name: "Menu" }))).toHaveAttribute(
      "data-opened",
    );
  },
};

const everyClosedState = everyValueOf(meta, "closedState", { args: { opened: true } });
export const EveryClosedState: Story = { ...everyClosedState, play: everyClosedState.play };

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", "align-items": "center", gap: "1rem" }}>
      <Burger size="xs" aria-label="Extra small" />
      <Burger size="sm" aria-label="Small" />
      <Burger size="md" aria-label="Medium" />
      <Burger size="lg" aria-label="Large" />
      <Burger size="xl" aria-label="Extra large" />
    </div>
  ),
  play: async ({ canvas }) => {
    const widthOf = (name: string) =>
      linesOf(canvas.getByRole("button", { name })).getBoundingClientRect().width;
    await expect(["Extra small", "Small", "Medium", "Large", "Extra large"].map(widthOf)).toEqual([
      12, 18, 24, 34, 42,
    ]);
  },
};

export const LineSize: Story = {
  args: { size: "xl", lineSize: 1 },
  play: async ({ canvas }) => {
    const lines = linesOf(canvas.getByRole("button", { name: "Menu" }));
    await expect(lines.getBoundingClientRect().height).toBe(1);
  },
};

export const Color: Story = {
  args: { color: "red" },
  play: async ({ canvas }) => {
    const button = canvas.getByRole("button", { name: "Menu" });
    await expect(getComputedStyle(linesOf(button)).backgroundColor).not.toBe(
      getComputedStyle(button).color,
    );
  },
};

export const Transition: Story = {
  args: { transitionDuration: 1000, transitionTimingFunction: "linear" },
  render: Toggled.render,
  play: async ({ canvas }) => {
    const style = getComputedStyle(linesOf(canvas.getByRole("button", { name: "Menu" })));
    await expect(style.transitionDuration).toBe("1s");
    await expect(style.transitionTimingFunction).toBe("linear");
  },
};

export const NamedByAHiddenChild: Story = {
  render: () => (
    <Burger>
      <VisuallyHidden>Main menu</VisuallyHidden>
    </Burger>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Main menu" })).toBeVisible();
  },
};

const everyOpened = everyValueOf(meta, "opened");
export const EveryOpened: Story = { ...everyOpened, play: everyOpened.play };
