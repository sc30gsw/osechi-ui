import { Button, Spoiler, Text } from "@osechi/core";
import { createSignal } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

function Recipe() {
  return (
    <>
      <Text>Rinse the rice three times, until the water runs clear.</Text>
      <Text>Leave it in fresh water for half an hour, then drain it.</Text>
      <Text>Cook it for twelve minutes, and let it stand for ten more.</Text>
    </>
  );
}

const meta = {
  component: Spoiler,
  argTypes: argTypesOf(Spoiler),
  args: { maxHeight: 48, showLabel: "Show more", hideLabel: "Show less" },
  render: (args) => (
    <Spoiler {...args}>
      <Recipe />
    </Spoiler>
  ),
} satisfies ComponentMeta<typeof Spoiler>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const ExpandsAndCollapses: Story = {
  args: { defaultExpanded: false, onExpandedChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("button", { name: "Show more" });
    await expect(control).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(control);
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(true);
    await expect(canvas.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await userEvent.click(control);
    await expect(args.onExpandedChange).toHaveBeenLastCalledWith(false);
    await expect(control).toHaveAccessibleName("Show more");
  },
};

export const MaxHeight: Story = {
  args: { id: "recipe", maxHeight: 24 },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("button", { name: "Show more" });
    await expect(control).toHaveAttribute("aria-controls", "recipe-region");
    await expect(document.getElementById("recipe-region")?.offsetHeight).toBe(24);
  },
};

export const FitsItsContent: Story = {
  args: { maxHeight: 600 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Cook it/)).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

const everyDefaultExpanded = everyValueOf(meta, "defaultExpanded");
export const EveryDefaultExpanded: Story = {
  ...everyDefaultExpanded,
  play: everyDefaultExpanded.play,
};

export const DefaultExpanded: Story = {
  args: { defaultExpanded: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  },
};

const everyExpanded = everyValueOf(meta, "expanded");
export const EveryExpanded: Story = { ...everyExpanded, play: everyExpanded.play };

export const HeldByTheApp: Story = {
  render: (args) => {
    const [expanded, setExpanded] = createSignal(false);
    return (
      <>
        <Button onClick={() => setExpanded((shown) => !shown)}>Toggle from outside</Button>
        <Spoiler {...args} expanded={expanded()} onExpandedChange={(next) => setExpanded(next)}>
          <Recipe />
        </Spoiler>
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Toggle from outside" }));
    await userEvent.click(canvas.getByRole("button", { name: "Show less" }));
    await expect(canvas.getByRole("button", { name: "Show more" })).toBeVisible();
  },
};

export const NoControlOnceExpanded: Story = {
  args: { hideLabel: null },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show more" }));
    await waitFor(() => expect(canvas.queryByRole("button")).toBeNull());
  },
};

export const NamesOfTheControl: Story = {
  args: { showAriaLabel: "Show more of the recipe", hideAriaLabel: "Show less of the recipe" },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Show more of the recipe" }));
    await expect(canvas.getByRole("button", { name: "Show less of the recipe" })).toHaveTextContent(
      "Show less",
    );
  },
};

export const TransitionDuration: Story = {
  args: { id: "slow-recipe", transitionDuration: 600 },
  play: async ({ canvas }) => {
    const content = document.getElementById("slow-recipe-region");
    await expect(content && getComputedStyle(content).transitionDuration).toBe("0.6s");
    const collapsed = content?.offsetHeight ?? 0;
    await userEvent.click(canvas.getByRole("button", { name: "Show more" }));
    await waitFor(() => expect(content?.offsetHeight).toBeGreaterThan(collapsed));
  },
};

export const ControlRef: Story = {
  render: (args) => {
    const [control, setControl] = createSignal<HTMLButtonElement>();
    return (
      <>
        <Button onClick={() => control()?.focus()}>Move the focus to the control</Button>
        <Spoiler {...args} controlRef={(element) => setControl(element)}>
          <Recipe />
        </Spoiler>
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Move the focus to the control" }));
    await expect(canvas.getByRole("button", { name: "Show more" })).toHaveFocus();
  },
};
