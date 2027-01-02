import { ExpandingStatus } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ExpandingStatus.Details,
  argTypes: argTypesOf(ExpandingStatus.Details),
  args: { children: "The meeting of Monday is recorded." },
  render: (args) => (
    <div style={{ "min-height": "10rem", "text-align": "center" }}>
      <ExpandingStatus defaultOpened>
        <ExpandingStatus.Target>Recording 0:42</ExpandingStatus.Target>
        <ExpandingStatus.Details {...args} />
      </ExpandingStatus>
    </div>
  ),
} satisfies ComponentMeta<typeof ExpandingStatus.Details>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("region", { name: "Recording 0:42" })).toBeVisible();
  },
};

export const Named: Story = {
  args: { "aria-label": "About this recording" },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("region", { name: "About this recording" })).toBeVisible();
  },
};
