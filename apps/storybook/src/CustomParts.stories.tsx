import { Box } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import type { ComponentProps } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  DeleteDialog,
  MuteButton,
  Star,
  TabsWithHints,
} from "../../playground/src/custom-parts.tsx";

const meta = {
  title: "Guides/Your own parts",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const storyOf = (part: () => JSX.Element) => ({
  render: (args: ComponentProps<typeof Box>) => <Box {...args}>{part()}</Box>,
});

export const DialogOnOurParts: Story = storyOf(() => <DeleteDialog />);
export const BehaviourOfYourOwn: Story = storyOf(() => <MuteButton />);
export const TooltipOnATab: Story = storyOf(() => <TabsWithHints />);
export const PartWithTheStylesApi: Story = storyOf(() => (
  <Star p="xs" bg="surface-panel" c="bright">
    Star
  </Star>
));
