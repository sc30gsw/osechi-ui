import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { windowTimeHooks } from "../../playground/src/hook-examples/window-time-hooks.ts";

const meta = {
  title: "Hooks/Window, time and place",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(windowTimeHooks);

export const CreateCountdown: Story = storyOf("createCountdown");
export const CreateFloatingWindow: Story = storyOf("createFloatingWindow");
export const CreateScrollSpy: Story = storyOf("createScrollSpy");
