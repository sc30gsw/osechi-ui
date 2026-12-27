import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { holdAndShareHooks } from "../../playground/src/hook-examples/hold-and-share-hooks.ts";

const meta = {
  title: "Hooks/Hold and share",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(holdAndShareHooks);

export const CreateHoldRepeat: Story = storyOf("createHoldRepeat");
export const CreateHoldRepeatHandlers: Story = storyOf("createHoldRepeatHandlers");
export const CreateBroadcastChannel: Story = storyOf("createBroadcastChannel");
export const LocalStorageValue: Story = storyOf(
  "writeLocalStorageValue and removeLocalStorageValue",
);
export const SessionStorageValue: Story = storyOf(
  "writeSessionStorageValue and removeSessionStorageValue",
);
