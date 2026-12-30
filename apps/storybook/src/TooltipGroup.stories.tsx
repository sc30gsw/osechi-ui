import { Button, Tooltip, type TooltipGroupProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Tooltip.Group,
  argTypes: argTypesOf(Tooltip.Group),
  render: (args: TooltipGroupProps) => (
    <div style={{ display: "flex", gap: "0.5rem", padding: "8rem" }}>
      <Tooltip.Group {...args}>
        <Tooltip label="Bold text">
          <Button>Bold</Button>
        </Tooltip>
        <Tooltip label="Italic text">
          <Button>Italic</Button>
        </Tooltip>
        <Tooltip label="Underlined text">
          <Button>Underline</Button>
        </Tooltip>
      </Tooltip.Group>
    </div>
  ),
} satisfies ComponentMeta<typeof Tooltip.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

const button = (name: string) => screen.getByRole("button", { name });

const saysOnly = (said: string | undefined) =>
  waitFor(
    () =>
      expect(
        [...document.querySelectorAll(".osechi-Tooltip-root")].map(
          ({ textContent }) => textContent,
        ),
      ).toEqual(said === undefined ? [] : [said]),
    { timeout: 3000 },
  );

export const Configurator: Story = configuratorOf(meta);

export const TheNextOneDoesNotWait: Story = {
  args: { openDelay: 400, closeDelay: 200 },
  play: async () => {
    await userEvent.hover(button("Bold"));
    await expect(document.querySelector(".osechi-Tooltip-root")).toBeNull();
    await saysOnly("Bold text");
    await userEvent.hover(button("Italic"));
    await waitFor(() => expect(button("Italic")).toHaveAccessibleDescription("Italic text"), {
      timeout: 200,
    });
    await saysOnly("Italic text");
    await userEvent.unhover(button("Italic"));
    await saysOnly(undefined);
  },
};

export const WithNoDelay: Story = {
  play: async () => {
    await userEvent.hover(button("Underline"));
    await saysOnly("Underlined text");
    await userEvent.unhover(button("Underline"));
    await saysOnly(undefined);
  },
};
