import { Box } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { HookExamples } from "../../playground/src/hook-examples/HookExamples.tsx";
import { valueHooks } from "../../playground/src/hook-examples/value-hooks.ts";

const meta = {
  title: "Hooks/Value and state",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

const shows =
  (hook: keyof typeof valueHooks): NonNullable<Story["render"]> =>
  (args) => (
    <Box {...args}>
      <HookExamples of={{ [hook]: valueHooks[hook] }} />
    </Box>
  );

export const CreateCounter: Story = { render: shows("createCounter") };
export const CreateToggle: Story = { render: shows("createToggle") };
export const CreateInputState: Story = { render: shows("createInputState") };
export const CreatePrevious: Story = { render: shows("createPrevious") };
export const CreateValidatedState: Story = { render: shows("createValidatedState") };
export const CreateStateHistory: Story = { render: shows("createStateHistory") };
export const CreateSetState: Story = { render: shows("createSetState") };
export const CreateListState: Story = { render: shows("createListState") };
export const CreateSet: Story = { render: shows("createSet") };
export const CreateMap: Story = { render: shows("createMap") };
export const CreateQueue: Story = { render: shows("createQueue") };
export const CreateUncontrolled: Story = { render: shows("createUncontrolled") };
