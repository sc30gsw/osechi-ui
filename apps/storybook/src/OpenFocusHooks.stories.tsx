import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { openFocusHooks } from "../../playground/src/hook-examples/open-focus-hooks.ts";

const meta = {
  title: "Hooks/Open and focus",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(openFocusHooks);

export const CreateCollapse: Story = storyOf("createCollapse");
export const CreateHorizontalCollapse: Story = storyOf("createHorizontalCollapse");
export const CreateClickOutside: Story = storyOf("createClickOutside");
export const CreateFocusTrap: Story = storyOf("createFocusTrap");
export const CreateFocusReturn: Story = storyOf("createFocusReturn");
export const CreateHover: Story = storyOf("createHover");
