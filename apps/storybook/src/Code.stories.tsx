import { Code, Text } from "@osechi/core";
import { expect, userEvent, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const command = "npm install @osechi/core";

const lines = [
  'import { Button } from "@osechi/core";',
  "",
  "export function Save() {",
  "  return <Button>Save</Button>;",
  "}",
].join("\n");

const meta = {
  component: Code,
  argTypes: argTypesOf(Code),
  args: { children: command },
} satisfies ComponentMeta<typeof Code>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const code = canvas.getByText(command);
    await expect(code.localName).toBe("code");
    await expect(code).toHaveAttribute("dir", "ltr");
    await expect(getComputedStyle(code).fontSize).toBe("14px");
  },
};

export const InASentence: Story = {
  render: () => (
    <Text>
      Run <Code>{command}</Code> in your project.
    </Text>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText(command)).display).toBe("inline");
  },
};

export const Block: Story = {
  args: { block: true, children: lines },
  play: async ({ canvas }) => {
    const block = canvas.getByText(/export function Save/);
    await expect(block.localName).toBe("pre");
    await expect(block.textContent).toBe(lines);
    await expect(getComputedStyle(block).padding).toBe("16px");
  },
};

/** A block whose lines can be too wide takes `tabindex={0}`, so that every browser lets the keyboard scroll it. */
export const BlockThatScrolls: Story = {
  args: {
    block: true,
    children: `${command} ${"@scope/package ".repeat(12)}`,
    tabindex: 0,
    w: 320,
  },
  play: async ({ canvas }) => {
    const block = canvas.getByText(/npm install/);
    await userEvent.tab();
    await expect(block).toHaveFocus();
    await expect(block.scrollWidth).toBeGreaterThan(block.clientWidth);
    block.scrollLeft = 40;
    await waitFor(() => expect(block.scrollLeft).toBe(40));
  },
};

export const Color: Story = {
  args: { color: "teal.1" },
  play: async ({ canvas }) => {
    const code = canvas.getByText(command);
    await expect(getComputedStyle(code).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const ColorWithItsOwnText: Story = {
  args: { block: true, children: lines, color: "violet.6", c: "white" },
  play: async ({ canvas }) => {
    const block = canvas.getByText(/export function Save/);
    await expect(getComputedStyle(block).color).toBe("rgb(255, 255, 255)");
  },
};

const everyBlock = everyValueOf(meta, "block");
export const EveryBlock: Story = { ...everyBlock, play: everyBlock.play };
