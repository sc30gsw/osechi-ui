import { Dropzone, type DropzoneStatusProps } from "@osechi/dropzone";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Dropzone.Uploading,
  argTypes: argTypesOf(Dropzone.Uploading),
  args: { children: "Uploading the image" },
  render: (args: DropzoneStatusProps) => (
    <Dropzone progress={40} onDrop={() => undefined}>
      <Dropzone.Idle>Drag an image here</Dropzone.Idle>
      <Dropzone.Uploading {...args} />
    </Dropzone>
  ),
} satisfies ComponentMeta<typeof Dropzone.Uploading>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const WhileFilesUpload: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Uploading the image")).toBeVisible();
    await expect(canvas.queryByText("Drag an image here")).toBeNull();
  },
};
