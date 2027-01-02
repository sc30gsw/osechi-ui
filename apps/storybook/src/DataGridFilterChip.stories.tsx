import { DataGrid } from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnIn } from "#/popover-plays.ts";
import { DataGridFiltersScene } from "#/data-grid-filters-scene.tsx";

const meta = {
  component: DataGrid.FilterChip,
  argTypes: argTypesOf(DataGrid.FilterChip),
  args: { label: "Owner", operator: "is", value: "Ada", onClear: fn() },
  render: (args) => (
    <DataGridFiltersScene>
      <DataGrid.FilterChip {...args} />
    </DataGridFiltersScene>
  ),
} satisfies ComponentMeta<typeof DataGrid.FilterChip>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const TellsWhatItHolds: Story = {
  args: { active: true, disabled: false, leftSection: "1" },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("button", { name: /1\s*Owner\s*is\s*Ada/ })).toBeEnabled();
    await userEvent.click(canvas.getByRole("button", { name: "Clear filter" }));
    await expect(args.onClear).toHaveBeenCalledTimes(1);
  },
};

export const ShowsItsNameAloneWhileItIsOff: Story = {
  args: { active: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Owner" })).toBeVisible();
    await expect(canvas.queryByText("Ada")).toBeNull();
    await expect(canvas.queryByRole("button", { name: "Clear filter" })).toBeNull();
  },
};

export const OpensAnEditor: Story = {
  args: { children: "Choose an owner", popoverProps: { onOpen: fn() } },
  play: async ({ args, canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Owner/ }));
    const editor = await within(canvasElement.ownerDocument.body).findByText("Choose an owner");
    await drawnIn(editor);
    await expect(args.popoverProps?.onOpen).toHaveBeenCalledTimes(1);
  },
};

export const TakesNoPress: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole("button")) await expect(button).toBeDisabled();
  },
};

export const PassesPropsToItsButtons: Story = {
  args: {
    clearButtonProps: { "aria-label": "Forget the owner" },
    controlProps: { onClick: fn(), title: "Who owns it" },
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByTitle("Who owns it"));
    await expect(args.controlProps?.onClick).toHaveBeenCalledTimes(1);
    await expect(canvas.getByRole("button", { name: "Forget the owner" })).toBeVisible();
  },
};
