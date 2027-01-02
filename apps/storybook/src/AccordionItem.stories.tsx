import { Accordion } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Accordion.Item,
  argTypes: argTypesOf(Accordion.Item),
  args: { value: "returns" },
  render: (args) => (
    <Accordion defaultValue="shipping">
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item {...args}>
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Returns panel</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
} satisfies ComponentMeta<typeof Accordion.Item>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const OpenedByItsControl: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Returns" }));
    await expect(canvas.getByRole("button", { name: "Returns" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await drawnIn(await canvas.findByText("Returns panel"));
  },
};
