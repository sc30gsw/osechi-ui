import { DataGrid, stringOperators } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridFiltersScene, roomsIn } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.TextFilter,
  argTypes: argTypesOf(DataGrid.TextFilter),
  args: { column: "name" },
  render: (args) => (
    <DataGridFiltersScene>
      <DataGrid.TextFilter {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.TextFilter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const FiltersAsTheUserTypes: Story = {
  args: { textInputProps: { onInput: fn() } },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Room" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", { name: "Value" }), "a");
    await expect(roomsIn(canvasElement)).toEqual(["ash", "oak"]);
    await expect(args.textInputProps?.onInput).toHaveBeenCalledTimes(1);
    await userEvent.click(body.getByRole("radio", { name: "Starts with" }));
    await expect(roomsIn(canvasElement)).toEqual(["ash"]);
  },
};

export const WithOperatorsOfItsOwn: Story = {
  args: {
    defaultOperator: "endsWith",
    operators: stringOperators.filter(({ value }) => value.endsWith("With")),
    placeholder: "A letter",
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Room" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", { name: "A letter" }), "k");
    await expect(roomsIn(canvasElement)).toEqual(["oak"]);
    await expect(body.getAllByRole("radio")).toHaveLength(2);
  },
};

export const WithItsOwnNameAndIcon: Story = {
  args: {
    clearButtonProps: { title: "Clear it" },
    controlProps: { title: "The name of a room" },
    disabled: false,
    label: "Called",
    leftSection: "→",
    popoverProps: { position: "bottom-end" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /→\s*Called/ })).toBeEnabled();
    await expect(canvas.getByTitle("The name of a room")).toBeVisible();
  },
};

export const TakesNoPress: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Room" })).toBeDisabled();
  },
};
