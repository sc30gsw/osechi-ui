import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridScene } from "#/data-grid-scene.tsx";

const meta = {
  component: DataGrid.SelectionBar,
  argTypes: argTypesOf(DataGrid.SelectionBar),
  render: (args) => (
    <DataGridScene selected={["solo", "team"]}>
      <DataGrid.SelectionBar {...args} />
    </DataGridScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.SelectionBar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const InThePlaceOfTheToolbar: Story = {
  args: { floating: false, withCloseButton: true, children: "Archive" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("2 selected")).toBeVisible();
    await expect(canvas.getByText("Archive")).toBeVisible();
    await expect(canvasElement.querySelector("[data-floating-bar]")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Clear selection" }));
    await expect(canvas.queryByText("2 selected")).toBeNull();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all rows" }));
    await expect(canvas.getByText("3 selected")).toBeVisible();
  },
};

export const WithoutACloseButton: Story = {
  args: { withCloseButton: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 selected")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Clear selection" })).toBeNull();
  },
};

export const WithCloseButtonProps: Story = {
  args: { closeButtonProps: { "aria-label": "Select none" } },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Select none" }));
    await expect(canvas.queryByText("2 selected")).toBeNull();
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all rows" }));
    await expect(canvas.getByText("3 selected")).toBeVisible();
  },
};

export const FloatsUnderTheGrid: Story = {
  args: { floating: true, floatingPosition: "grid" },
  play: async ({ canvas, canvasElement }) => {
    const bar = canvas.getByText("2 selected").parentElement;
    await expect(bar).toHaveStyle({ position: "static" });
    await expect(canvasElement.querySelector('[data-floating-bar="grid"]')).toContainElement(bar);
  },
};

export const FloatsAtTheBottomOfTheWindow: Story = {
  args: { floating: true, floatingPosition: "viewport" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 selected").parentElement).toHaveStyle({ position: "fixed" });
  },
};
