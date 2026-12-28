import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { hookStoryOf } from "#/hook-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { browserRequestHooks } from "../../playground/src/hook-examples/browser-request-hooks.ts";

const meta = {
  title: "Hooks/Browser requests",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = hookStoryOf(browserRequestHooks);

export const CreateClipboard: Story = storyOf("createClipboard");
