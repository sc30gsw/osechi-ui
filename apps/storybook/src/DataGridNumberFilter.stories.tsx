import { DataGrid, numberOperators } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridFiltersScene, roomsIn } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.NumberFilter,
  argTypes: argTypesOf(DataGrid.NumberFilter),
  args: { column: "seats" },
  render: (args) => (
    <DataGridFiltersScene>
      <DataGrid.NumberFilter {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.NumberFilter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FiltersAsTheUserTypes: Story = {
  args: { numberInputProps: { onChange: fn() } },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Seats" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("spinbutton", { name: "Value" }), "8");
    await expect(roomsIn(canvasElement)).toEqual(["oak"]);
    await expect(args.numberInputProps?.onChange).toHaveBeenCalledWith(8);
    await userEvent.click(body.getByText("≥"));
    await expect(roomsIn(canvasElement)).toEqual(["ash", "oak", "fir"]);
  },
};

export const WithAUnitOnTheChip: Story = {
  args: {
    defaultOperator: "lte",
    formatValue: (seats) => `${seats} seats`,
    operators: numberOperators.filter(({ value }) => value.endsWith("te")),
    placeholder: "How many",
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Seats" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByPlaceholderText("How many"), "8");
    await expect(roomsIn(canvasElement)).toEqual(["elm", "oak"]);
    await expect(canvas.getByText("8 seats")).toBeVisible();
    await expect(body.getAllByRole("radio")).toHaveLength(2);
  },
};

export const WithItsOwnNameAndIcon: Story = {
  args: {
    clearButtonProps: { title: "Clear it" },
    controlProps: { title: "The seats of a room" },
    disabled: false,
    label: "Chairs",
    leftSection: "→",
    popoverProps: { position: "bottom-end" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /→\s*Chairs/ })).toBeEnabled();
    await expect(canvas.getByTitle("The seats of a room")).toBeVisible();
  },
};

export const TakesNoPress: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Seats" })).toBeDisabled();
  },
};
