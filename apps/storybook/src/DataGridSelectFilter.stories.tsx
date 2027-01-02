import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { DataGridFiltersScene, roomsIn } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.SelectFilter,
  argTypes: argTypesOf(DataGrid.SelectFilter),
  args: { column: "floor" },
  render: (args) => (
    <DataGridFiltersScene>
      <DataGrid.SelectFilter {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.SelectFilter>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const ChoosesSeveralOptions: Story = {
  args: { maxDisplayedValues: 1, multiple: true, searchable: false, withCounts: true },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Floor" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("checkbox", { name: /First\s*2/ }));
    await userEvent.click(body.getByRole("checkbox", { name: /Third\s*1/ }));
    await expect(roomsIn(canvasElement)).toEqual(["elm", "oak", "fir"]);
    await expect(canvas.getByText("2 selected")).toBeVisible();
    await expect(body.queryByRole("textbox")).toBeNull();
  },
};

export const ChoosesOneOption: Story = {
  args: {
    data: ["First", { value: "Third", label: "The top" }],
    multiple: false,
    withCounts: false,
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Floor" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("radio", { name: "The top" }));
    await expect(roomsIn(canvasElement)).toEqual(["fir"]);
    await expect(canvas.getByRole("button", { name: /The top/ })).toBeVisible();
  },
};

export const SearchesItsOptions: Story = {
  args: { searchable: true },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Floor" }));
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.type(await body.findByRole("textbox", { name: "Search" }), "ir");
    await expect(body.getAllByRole("checkbox")).toHaveLength(2);
    await expect(body.queryByRole("checkbox", { name: /Second/ })).toBeNull();
  },
};

export const WithItsOwnNameAndIcon: Story = {
  args: {
    clearButtonProps: { title: "Clear it" },
    controlProps: { title: "The floor of a room" },
    disabled: false,
    label: "Level",
    leftSection: "↕",
    popoverProps: { position: "bottom-end" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: /↕\s*Level/ })).toBeEnabled();
    await expect(canvas.getByTitle("The floor of a room")).toBeVisible();
  },
};

export const TakesNoPress: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Floor" })).toBeDisabled();
  },
};
