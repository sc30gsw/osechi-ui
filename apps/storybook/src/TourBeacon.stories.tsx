import { Button, Tour, type TourBeaconProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { onPage, partOf } from "#/tour-plays.ts";

const meta = {
  component: Tour.Beacon,
  argTypes: argTypesOf(Tour.Beacon),
  args: { target: "#tour-beacon-save" },
  render: (args: TourBeaconProps) => (
    <div style={{ display: "flex", gap: "3rem", padding: "2rem" }}>
      <Button id="tour-beacon-save">Save</Button>
      <Button id="tour-beacon-share">Share</Button>
      <Tour.Root active stepsCount={1}>
        <Tour.Beacon {...args} />
      </Tour.Root>
    </div>
  ),
} satisfies ComponentMeta<typeof Tour.Beacon>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Pressed: Story = {
  args: { onClick: fn() },
  play: async ({ args }) => {
    await userEvent.click(await onPage().findByRole("button", { name: "Start tour" }));
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

export const BesideAnotherTarget: Story = {
  args: { target: "#tour-beacon-share" },
  play: async () => {
    await waitFor(() => expect(partOf("beacon")).not.toBeNull());
  },
};
