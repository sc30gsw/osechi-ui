import { Table, type TableScrollContainerProps } from "@osechi/core";
import { expect, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";

const meta = {
  component: Table.ScrollContainer,
  argTypes: argTypesOf(Table.ScrollContainer),
  args: { minWidth: 500 },
  render: (args: TableScrollContainerProps) => (
    <Table.ScrollContainer {...args} data-testid="shown">
      <Table>
        <Table.Caption>What grows in the garden</Table.Caption>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Crop</Table.Th>
            <Table.Th>Sown</Table.Th>
            <Table.Th>Kilograms</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>Basil</Table.Td>
            <Table.Td>3 March</Table.Td>
            <Table.Td>1.1</Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>Carrot</Table.Td>
            <Table.Td>10 March</Table.Td>
            <Table.Td>11.4</Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>Mint</Table.Td>
            <Table.Td>24 March</Table.Td>
            <Table.Td>2.6</Table.Td>
          </Table.Tr>
        </Table.Tbody>
        <Table.Tfoot>
          <Table.Tr>
            <Table.Th>Together</Table.Th>
            <Table.Td />
            <Table.Td>15.1</Table.Td>
          </Table.Tr>
        </Table.Tfoot>
      </Table>
    </Table.ScrollContainer>
  ),
} satisfies ComponentMeta<typeof Table.ScrollContainer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const { width } = canvas.getByRole("table").getBoundingClientRect();
    await expect(width).toBeGreaterThanOrEqual(500);
  },
};

export const Native: Story = {
  args: { type: "native", tabindex: 0, role: "group", "aria-label": "Crops" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("shown")).overflowX).toBe("auto");
  },
};

export const MaxHeight: Story = {
  args: { maxHeight: 100 },
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]") as HTMLElement;
    await waitFor(() => expect(viewport.tabIndex).toBe(0));
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
  },
};

export const ScrollAreaProps: Story = {
  args: { scrollAreaProps: { type: "always" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".osechi-ScrollArea-scrollbar")).toBeInTheDocument();
  },
};

const everyType = everyValueOf(meta, "type", {
  args: { tabindex: 0, role: "group", "aria-label": "Crops" },
});
export const EveryType: Story = { ...everyType, play: everyType.play };
