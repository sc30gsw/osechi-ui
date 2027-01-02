import { Button, HoverCard, type HoverCardGroupProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: HoverCard.Group,
  argTypes: argTypesOf(HoverCard.Group),
  render: (args: HoverCardGroupProps) => (
    <div style={{ display: "flex", gap: "0.5rem", padding: "8rem" }}>
      <HoverCard.Group {...args}>
        <HoverCard>
          <HoverCard.Target>
            <Button variant="default">Hana</Button>
          </HoverCard.Target>
          <HoverCard.Dropdown>Designs the calendar</HoverCard.Dropdown>
        </HoverCard>
        <HoverCard>
          <HoverCard.Target>
            <Button variant="default">Ren</Button>
          </HoverCard.Target>
          <HoverCard.Dropdown>Writes the guides</HoverCard.Dropdown>
        </HoverCard>
      </HoverCard.Group>
    </div>
  ),
} satisfies ComponentMeta<typeof HoverCard.Group>;

export default meta;

type Story = ComponentStory<typeof meta>;

const button = (name: string) => screen.getByRole("button", { name });

const cards = () =>
  [...document.querySelectorAll(".osechi-HoverCard-dropdown")].map(
    ({ textContent }) => textContent,
  );

async function showsOnly(said: string | undefined): Promise<void> {
  const wanted = said === undefined ? [] : [said];
  await drawnUntil(() => cards().join("|") === wanted.join("|"), "another card is open");
  await expect(cards()).toEqual(wanted);
}

export const Configurator: Story = configuratorOf(meta);

export const TheNextOneDoesNotWait: Story = {
  args: { closeDelay: 200, openDelay: 400 },
  play: async () => {
    await userEvent.hover(button("Hana"));
    await expect(cards()).toEqual([]);
    await showsOnly("Designs the calendar");
    await userEvent.hover(button("Ren"));
    await expect(button("Ren")).toHaveAttribute("aria-expanded", "true");
    await showsOnly("Writes the guides");
    await userEvent.unhover(button("Ren"));
    await showsOnly(undefined);
  },
};

export const WithNoDelay: Story = {
  play: async () => {
    await userEvent.hover(button("Hana"));
    await showsOnly("Designs the calendar");
    await userEvent.unhover(button("Hana"));
    await showsOnly(undefined);
  },
};
