import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { afterDragging, pdf } from "#/dropzone-plays.ts";

const meta = {
  component: Dropzone.Reject,
  argTypes: argTypesOf(Dropzone.Reject),
  args: { children: "Only images can be added" },
  render: (args: DropzoneStatusProps) => (
    <Dropzone accept={["image/*"]} onDrop={() => undefined}>
      <Dropzone.Reject {...args} />
    </Dropzone>
  ),
} satisfies ComponentMeta<typeof Dropzone.Reject>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FilesOver: Story = {
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.queryByText("Only images can be added")).toBeNull();
    await afterDragging(canvasElement, [pdf]);
    await expect(canvas.getByText("Only images can be added")).toBeVisible();
  },
};
