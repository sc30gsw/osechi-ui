import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.Footer,
  argTypes: argTypesOf(DataGrid.Footer),
  render: (args) => (
    <DataGridScene pageSize={1} selected={["solo"]}>
      <DataGrid.Footer {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.Footer>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const bodyRows = (canvasElement: HTMLElement) => canvasElement.querySelectorAll("tbody tr").length;

export const MovesThroughThePages: Story = {
  args: {
    pageSizeOptions: [1, 2, 10],
    pagination: "pages",
    statusFormat: "compact",
    withPageSize: true,
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent(/^1–1 of 3$/);
    await userEvent.click(canvas.getByRole("button", { name: "3" }));
    await expect(canvas.getByRole("status")).toHaveTextContent("3–3 of 3");
    await expect(canvas.getByText("Studio")).toBeVisible();
    await userEvent.click(canvas.getByRole("combobox", { name: "Rows per page" }));
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("option", { name: "2 / page" }),
    );
    await expect(canvas.getByRole("status")).toHaveTextContent("3–3 of 3");
    await userEvent.click(canvas.getByRole("button", { name: "Previous page" }));
    await expect(bodyRows(canvasElement)).toBe(2);
  },
};

export const ShowsArrowsAlone: Story = {
  args: { pagination: "arrows", statusFormat: "long", withPageSize: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("Showing 1–1 of 3 · 1 selected");
    await expect(canvas.getByText("Page 1 of 3")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "2" })).toBeNull();
    await expect(canvas.queryByRole("combobox")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Next page" }));
    await expect(canvas.getByText("Page 2 of 3")).toBeVisible();
  },
};

export const ShowsTheStatusAlone: Story = {
  args: { pagination: "none" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Next page" })).toBeNull();
    await expect(canvas.queryByRole("combobox")).toBeNull();
  },
};

const onOnePage = (args: Parameters<NonNullable<typeof meta.render>>[0]) => (
  <DataGridScene pageSize={10}>
    <DataGrid.Footer {...args} />
  </DataGridScene>
);

export const HidesTheOnlyPage: Story = {
  args: { hideWithOnePage: true },
  render: onOnePage,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("3 rows");
    await expect(canvas.queryByRole("button", { name: "1" })).toBeNull();
  },
};

export const KeepsTheOnlyPage: Story = {
  args: { hideWithOnePage: false },
  render: onOnePage,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("status")).toHaveTextContent("1–3 of 3");
    await expect(canvas.getByRole("button", { name: "1" })).toBeVisible();
  },
};

export const PassesPropsToTheSelectAndThePages: Story = {
  args: {
    pageSizeOptions: [1, 2, 10],
    paginationProps: { onChange: fn(), withEdges: true },
    selectProps: { onChange: fn(), placeholder: "Rows" },
  },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByPlaceholderText("Rows")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Last page" }));
    await expect(args.paginationProps?.onChange).toHaveBeenCalledWith(3);
    await userEvent.click(canvas.getByRole("combobox", { name: "Rows per page" }));
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("option", { name: "2 / page" }),
    );
    await expect(args.selectProps?.onChange).toHaveBeenCalledTimes(1);
  },
};

export const HoldsAFooterOfItsOwn: Story = {
  args: { children: "Counted this morning" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Counted this morning")).toBeVisible();
    await expect(canvas.queryByRole("status")).toBeNull();
  },
};
