import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { valueHooks } from "../../playground/src/hook-examples/value-hooks.ts";

const meta = {
  title: "Hooks/Value and state",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(valueHooks);

export const CreateCounter: Story = storyOf("createCounter");
export const CreateToggle: Story = storyOf("createToggle");
export const CreateInputState: Story = storyOf("createInputState");
export const CreatePrevious: Story = storyOf("createPrevious");
export const CreateValidatedState: Story = storyOf("createValidatedState");
export const CreateStateHistory: Story = storyOf("createStateHistory");
export const CreateSetState: Story = storyOf("createSetState");
export const CreateListState: Story = storyOf("createListState");
export const CreateSet: Story = storyOf("createSet");
export const CreateMap: Story = storyOf("createMap");
export const CreateQueue: Story = storyOf("createQueue");
export const CreateUncontrolled: Story = storyOf("createUncontrolled");
