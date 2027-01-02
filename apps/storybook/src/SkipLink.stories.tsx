import { Button, SkipLink, type SkipLinkProps, Text } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

/** Press Tab in the story: the link comes in at the top. Press Enter: the focus goes to the orders, past the menu. */
const meta = {
  component: SkipLink,
  argTypes: argTypesOf(SkipLink),
  args: { target: "story-orders", children: "Skip to the orders" },
  render: (args: SkipLinkProps) => (
    <div style={{ "min-height": "12rem" }}>
      <SkipLink {...args} />
      <nav aria-label="Menu">
        <Button variant="subtle">Home</Button>
        <Button variant="subtle">Guests</Button>
      </nav>
      <section id="story-orders" aria-label="Orders">
        <Text>Orders of today</Text>
        <Button>Add an order</Button>
      </section>
    </div>
  ),
} satisfies ComponentMeta<typeof SkipLink>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const SkipsTheMenu: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Skip to the orders" });
    await userEvent.tab();
    await expect(link).toHaveFocus();
    await expect(getComputedStyle(link).clipPath).toBe("none");
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByRole("region", { name: "Orders" })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole("button", { name: "Add an order" })).toHaveFocus();
  },
};

export const InView: Story = {
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Skip to the orders" });
    link.focus();
    await expect(link).toHaveFocus();
  },
};
