import { createVirtualRows, Paper, Table, type TableProps } from "@osechi/core";
import { For } from "solid-js";
import { expect, waitFor } from "storybook/test";
import { argTypesOf } from "virtual:story-controls";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf, keywordGroupsOfAPropertySetByAVariable } from "#/every-value.tsx";

const meta = {
  component: Table,
  argTypes: argTypesOf(Table),
  args: {
    data: {
      caption: "What grows in the garden",
      head: ["Crop", "Sown", "Kilograms"],
      body: [
        ["Basil", "3 March", 1.1],
        ["Carrot", "10 March", 11.4],
        ["Mint", "24 March", 2.6],
      ],
      foot: ["Together", "", 15.1],
    },
  },
  render: (args: TableProps) => <Table {...args} data-testid="shown" />,
} satisfies ComponentMeta<typeof Table>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table", { name: "What grows in the garden" })).toBeVisible();
    await expect(canvas.getByRole("columnheader", { name: "Crop" })).toBeVisible();
  },
};

export const FixedLayout: Story = {
  args: { layout: "fixed" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("shown")).tableLayout).toBe("fixed");
  },
};

export const CaptionOnTop: Story = {
  args: { captionSide: "top" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("shown")).captionSide).toBe("top");
  },
};

export const BorderColor: Story = {
  args: { borderColor: "rgb(192, 38, 38)", withTableBorder: true, withColumnBorders: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("shown")).borderTopColor).toBe(
      "rgb(192, 38, 38)",
    );
  },
};

export const HorizontalSpacing: Story = {
  args: { horizontalSpacing: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("cell", { name: "10 March" })).paddingLeft).toBe(
      "32px",
    );
  },
};

export const VerticalSpacing: Story = {
  args: { verticalSpacing: "xs" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("cell", { name: "10 March" })).paddingTop).toBe(
      "8px",
    );
  },
};

export const StripedColor: Story = {
  args: { striped: true, stripedColor: "rgba(234, 179, 8, 0.25)" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("row", { name: /Basil/ })).backgroundColor).toBe(
      "rgba(234, 179, 8, 0.25)",
    );
  },
};

export const TabularNums: Story = {
  args: { tabularNums: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId("shown")).fontVariantNumeric).toBe(
      "tabular-nums",
    );
  },
};

export const HighlightOnHover: Story = {
  args: { highlightOnHover: true, highlightOnHoverColor: "rgba(59, 130, 246, 0.25)" },
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole("cell", { name: "10 March" }));
    await expect(canvas.getByRole("row", { name: /Carrot/ })).toHaveAttribute("data-hover");
  },
};

const fromParts = {
  args: {},
  render: (args: TableProps) => (
    <Table {...args} data-testid="shown">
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
          <Table.Th scope="row">Basil</Table.Th>
          <Table.Td>3 March</Table.Td>
          <Table.Td>1.1</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Th scope="row">Carrot</Table.Th>
          <Table.Td>10 March</Table.Td>
          <Table.Td>11.4</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Th scope="row">Mint</Table.Th>
          <Table.Td>24 March</Table.Td>
          <Table.Td>2.6</Table.Td>
        </Table.Tr>
      </Table.Tbody>
      <Table.Tfoot>
        <Table.Tr>
          <Table.Th scope="row">Together</Table.Th>
          <Table.Td />
          <Table.Td>15.1</Table.Td>
        </Table.Tr>
      </Table.Tfoot>
    </Table>
  ),
};

export const FromParts: Story = {
  ...fromParts,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("rowheader", { name: "Carrot" })).toBeVisible();
    await expect(canvas.getAllByRole("row")).toHaveLength(5);
    await expect(canvas.getByRole("cell", { name: "11.4" })).toBeVisible();
  },
};

export const Vertical: Story = {
  args: { variant: "vertical", layout: "fixed" },
  render: (args: TableProps) => (
    <Table {...args}>
      <Table.Tbody>
        <Table.Tr>
          <Table.Th scope="row" w={160}>
            Garden
          </Table.Th>
          <Table.Td>Behind the school</Table.Td>
        </Table.Tr>
        <Table.Tr>
          <Table.Th scope="row">Beds</Table.Th>
          <Table.Td>Three, facing south</Table.Td>
        </Table.Tr>
      </Table.Tbody>
    </Table>
  ),
  play: async ({ canvas }) => {
    const heading = canvas.getByRole("rowheader", { name: "Garden" });
    await expect(getComputedStyle(heading).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const TransparentInACard: Story = {
  args: { variant: "transparent" },
  render: (args: TableProps) => (
    <Paper p="md">
      <Table {...args}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Crop</Table.Th>
            <Table.Th>Sown</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <Table.Tr>
            <Table.Td>Basil</Table.Td>
            <Table.Td>3 March</Table.Td>
          </Table.Tr>
          <Table.Tr>
            <Table.Td>Mint</Table.Td>
            <Table.Td>24 March</Table.Td>
          </Table.Tr>
        </Table.Tbody>
      </Table>
    </Paper>
  ),
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("table")).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
  },
};

export const StickyHeader: Story = {
  args: { stickyHeader: true, stickyHeaderOffset: 8 },
  render: (args: TableProps) => (
    <Table.ScrollContainer minWidth={300} maxHeight={120}>
      <Table {...args}>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Number</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <For each={Array.from({ length: 20 }, (_, index) => index + 1)}>
            {(number) => (
              <Table.Tr>
                <Table.Td>{number}</Table.Td>
              </Table.Tr>
            )}
          </For>
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  ),
  play: async ({ canvas, canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]") as HTMLElement;
    await waitFor(() => expect(viewport.tabIndex).toBe(0));
    viewport.scrollTop = 200;
    const heading = canvas.getByRole("columnheader", { name: "Number" });
    await expect(Math.round(heading.getBoundingClientRect().top)).toBe(
      Math.round(viewport.getBoundingClientRect().top) + 8,
    );
  },
};

const plantNumbers = Array.from({ length: 5000 }, (_, index) => String(index + 1));

function FiveThousandRows(props: TableProps) {
  const rows = createVirtualRows({
    keys: () => plantNumbers,
    estimateHeight: 45,
    headerHeight: 36,
  });
  return (
    <Table.ScrollContainer
      minWidth={300}
      maxHeight={400}
      scrollAreaProps={{ viewportRef: rows.scrollerRef }}
    >
      <Table {...props} aria-label="Every plant" aria-rowcount={5001}>
        <Table.Thead>
          <Table.Tr aria-rowindex={1}>
            <Table.Th>Number</Table.Th>
            <Table.Th>Bed</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          <For each={rows.entries()}>
            {(entry) =>
              entry.kind === "space" ? (
                <tr aria-hidden="true">
                  <td colspan={2} style={{ height: `${entry.height}px`, padding: 0 }} />
                </tr>
              ) : (
                <Table.Tr ref={entry.ref} aria-rowindex={entry.index + 2}>
                  <Table.Td>{entry.key}</Table.Td>
                  <Table.Td>{(entry.index % 12) + 1}</Table.Td>
                </Table.Tr>
              )
            }
          </For>
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

export const OnlyTheRowsInView: Story = {
  args: { layout: "fixed", stickyHeader: true, striped: true },
  render: (args: TableProps) => <FiveThousandRows {...args} />,
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("row", { name: "3 3" })).toBeVisible();
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]") as HTMLElement;
    viewport.scrollTop = 45 * 2501;
    const row = await waitFor(() => canvas.getByRole("row", { name: "2505 9" }));
    await expect(row).toBeVisible();
    await expect(row).toHaveAttribute("aria-rowindex", "2506");
    await expect(getComputedStyle(row).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    await expect(canvas.getAllByRole("row").length).toBeLessThan(40);
  },
};

const everyLayout = everyValueOf(meta, "layout", {
  alike: keywordGroupsOfAPropertySetByAVariable("auto", "auto"),
});
export const EveryLayout: Story = { ...everyLayout, play: everyLayout.play };

const everyCaptionSide = everyValueOf(meta, "captionSide");
export const EveryCaptionSide: Story = { ...everyCaptionSide, play: everyCaptionSide.play };

const everyWithTableBorder = everyValueOf(meta, "withTableBorder");
export const EveryWithTableBorder: Story = {
  ...everyWithTableBorder,
  play: everyWithTableBorder.play,
};

const everyWithColumnBorders = everyValueOf(meta, "withColumnBorders");
export const EveryWithColumnBorders: Story = {
  ...everyWithColumnBorders,
  play: everyWithColumnBorders.play,
};

const everyWithRowBorders = everyValueOf(meta, "withRowBorders");
export const EveryWithRowBorders: Story = {
  ...everyWithRowBorders,
  play: everyWithRowBorders.play,
};

const everyStriped = everyValueOf(meta, "striped", {
  alike: [
    {
      values: ["true", "odd"],
      because: { kind: "design", reason: "striped alone fills the odd rows" },
    },
  ],
});
export const EveryStriped: Story = { ...everyStriped, play: everyStriped.play };

const everyTabularNums = everyValueOf(meta, "tabularNums");
export const EveryTabularNums: Story = { ...everyTabularNums, play: everyTabularNums.play };

const everyVariant = everyValueOf({ ...meta, ...fromParts }, "variant");
export const EveryVariant: Story = { ...everyVariant, play: everyVariant.play };

const everyHighlightOnHover = everyValueOf(meta, "highlightOnHover", {
  observe: {
    name: "whether its rows answer the pointer",
    of: (container) => [[String(container.querySelector("tr")?.hasAttribute("data-hover"))]],
  },
});
export const EveryHighlightOnHover: Story = {
  ...everyHighlightOnHover,
  play: everyHighlightOnHover.play,
};

const everyStickyHeader = everyValueOf(meta, "stickyHeader", {
  observe: {
    name: "the position of its header",
    of: (container) => [[getComputedStyle(container.querySelector("thead") as Element).position]],
  },
});
export const EveryStickyHeader: Story = { ...everyStickyHeader, play: everyStickyHeader.play };
