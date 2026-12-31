import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { pageInputHooks } from "../../playground/src/hook-examples/page-input-hooks.ts";

const meta = {
  title: "Hooks/Page and input",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(pageInputHooks);

export const CreateHotkeys: Story = storyOf("createHotkeys");
export const CreateWindowEvent: Story = storyOf("createWindowEvent");
export const CreateDocumentVisibility: Story = storyOf("createDocumentVisibility");
export const CreatePageLeave: Story = storyOf("createPageLeave");
export const CreateTextSelection: Story = storyOf("createTextSelection");
export const CreateMutationObserver: Story = storyOf("createMutationObserver");
export const CreateMutationObserverTarget: Story = storyOf("createMutationObserverTarget");
export const CreateEnv: Story = storyOf("createEnv");
