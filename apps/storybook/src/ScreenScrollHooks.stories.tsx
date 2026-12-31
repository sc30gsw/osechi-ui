import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { screenScrollHooks } from "../../playground/src/hook-examples/screen-scroll-hooks.ts";

const meta = {
  title: "Hooks/Screen and scroll",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(screenScrollHooks);

export const CreateElementSize: Story = storyOf("createElementSize");
export const CreateResizeObserver: Story = storyOf("createResizeObserver");
export const CreateViewportSize: Story = storyOf("createViewportSize");
export const CreateMediaQuery: Story = storyOf("createMediaQuery");
export const CreateInViewport: Story = storyOf("createInViewport");
export const CreateIntersection: Story = storyOf("createIntersection");
export const CreateWindowScroll: Story = storyOf("createWindowScroll");
export const CreateScrollDirection: Story = storyOf("createScrollDirection");
export const CreateHeadroom: Story = storyOf("createHeadroom");
