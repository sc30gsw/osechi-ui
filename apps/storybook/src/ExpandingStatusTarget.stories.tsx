import { ExpandingStatus } from "@osechi/animated";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: ExpandingStatus.Target,
  argTypes: argTypesOf(ExpandingStatus.Target),
  args: { children: "Recording 0:42" },
  render: (args) => (
    <div style={{ "min-height": "10rem", "text-align": "center" }}>
      <ExpandingStatus>
        <ExpandingStatus.Target {...args} />
        <ExpandingStatus.Details>The meeting of Monday is recorded.</ExpandingStatus.Details>
      </ExpandingStatus>
    </div>
  ),
} satisfies ComponentMeta<typeof ExpandingStatus.Target>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Recording 0:42" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};

export const Disabled: Story = { args: { disabled: true } };
