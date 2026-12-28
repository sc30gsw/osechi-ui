import { Button, ButtonGroup, ButtonGroupSection } from "@osechi/core";
import { createCounter } from "@osechi/primitives";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, waitFor } from "storybook/test";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ButtonGroup,
  argTypes: argTypesOf(ButtonGroup),
  args: { "aria-label": "Actions" },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="default">First</Button>
      <Button variant="default">Second</Button>
    </ButtonGroup>
  ),
} satisfies ComponentMeta<typeof ButtonGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Horizontal: Story = {
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(group).toHaveAttribute("data-orientation", "horizontal");
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(group).toHaveAttribute("data-orientation", "vertical");
  },
};

export const BorderWidth: Story = {
  args: { borderWidth: 2 },
  play: async ({ canvas }) => {
    const group = canvas.getByRole("group", { name: "Actions" });
    await expect(getComputedStyle(group).getPropertyValue("--button-border-width")).toBe(
      "calc(0.125rem * 1)",
    );
  },
};

export const EveryOrientation: Story = {
  ...everyValueOf(meta, "orientation"),
  play: everyValueOf(meta, "orientation").play,
};

export const ACounter: Story = {
  args: { "aria-label": "Guests" },
  render: (args) => {
    const [guests, { increment, decrement }] = createCounter(1, { min: 0 });
    return (
      <ButtonGroup {...args}>
        <Button variant="default" onClick={decrement}>
          One fewer
        </Button>
        <ButtonGroupSection variant="default" miw={80}>
          <output aria-label="Number of guests">{guests()}</output>
        </ButtonGroupSection>
        <Button variant="default" onClick={increment}>
          One more
        </Button>
      </ButtonGroup>
    );
  },
  play: async ({ canvas }) => {
    const count = canvas.getByRole("status");
    const press = (name: string) => userEvent.click(canvas.getByRole("button", { name }));
    await press("One more");
    await waitFor(() => expect(count.textContent).toBe("2"));
    for (let presses = 0; presses < 3; presses += 1) await press("One fewer");
    await waitFor(() => expect(count.textContent).toBe("0"));
  },
};
