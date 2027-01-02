import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridFiltersScene, roomsIn } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.ToggleFilter,
  argTypes: argTypesOf(DataGrid.ToggleFilter),
  args: { column: "free" },
  render: (args) => (
    <DataGridFiltersScene>
      <DataGrid.ToggleFilter {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.ToggleFilter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FiltersWhileItIsPressed: Story = {
  args: { controlProps: { onClick: fn() }, disabled: false, value: true },
  play: async ({ args, canvas, canvasElement }) => {
    const chip = canvas.getByRole("button", { name: "Free" });
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(roomsIn(canvasElement)).toEqual(["elm", "fir"]);
    await userEvent.click(chip);
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    await expect(roomsIn(canvasElement)).toHaveLength(4);
    await expect(args.controlProps?.onClick).toHaveBeenCalledTimes(2);
  },
};

export const WithAnotherValue: Story = {
  args: { label: "Taken", leftSection: "•", value: false },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: /•\s*Taken/ }));
    await expect(roomsIn(canvasElement)).toEqual(["ash", "oak"]);
  },
};

export const TakesNoPress: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Free" })).toBeDisabled();
  },
};
