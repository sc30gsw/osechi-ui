import { Accordion } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Accordion.Control,
  argTypes: argTypesOf(Accordion.Control),
  args: { children: "Returns" },
  render: (args) => (
    <Accordion>
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Shipping panel</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control {...args} />
        <Accordion.Panel>Returns panel</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
} satisfies ComponentMeta<typeof Accordion.Control>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const OpensItsItem: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Returns" }));
    await drawnIn(await canvas.findByText("Returns panel"));
  },
};

export const WithAnIcon: Story = {
  args: { icon: "New" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /Returns/ })).toHaveTextContent("New");
  },
};

export const WithItsOwnChevron: Story = {
  args: { chevron: "+" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /Returns/ })).toHaveTextContent("+");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    const returns = canvas.getByRole("button", { name: "Returns" });
    await expect(returns).toBeDisabled();
    await userEvent.click(returns);
    await expect(returns).toHaveAttribute("aria-expanded", "false");
  },
};
