import { Box, createMatches } from "@osechi/core";
import { For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  title: "Hooks/Responsive values",
  tags: ["!autodocs"],
  component: Box,
  argTypes: argTypesOf(Box),
} satisfies ComponentMeta<typeof Box>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const CreateMatches: Story = {
  render: (args) => {
    const columns = createMatches({ base: 1, sm: 2, "1000px": 3, lg: 4 });
    return (
      <Box {...args}>
        <p>
          Columns at this width: <output>{columns()}</output>
        </p>
        <Box display="grid" style={{ "grid-template-columns": `repeat(${columns()}, 1fr)` }}>
          <For each={["One", "Two", "Three", "Four"]}>
            {(name) => (
              <Box bd="1px solid gray" p="xs">
                {name}
              </Box>
            )}
          </For>
        </Box>
      </Box>
    );
  },
  play: async ({ canvas }) => {
    const { matches: isLarge } = window.matchMedia("(min-width: 75em)");
    const { matches: isSmall } = window.matchMedia("(min-width: 48em)");
    const { matches: isWide } = window.matchMedia("(min-width: 62.5em)");
    const columns = isLarge ? 4 : isWide ? 3 : isSmall ? 2 : 1;
    await waitFor(() => expect(canvas.getByRole("status").textContent).toBe(String(columns)));
    const tops = ["One", "Two", "Three", "Four"].map(
      (name) => canvas.getByText(name).getBoundingClientRect().top,
    );
    await expect(new Set(tops).size).toBe(Math.ceil(4 / columns));
  },
};
