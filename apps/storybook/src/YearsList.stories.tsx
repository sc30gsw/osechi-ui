import { YearsList } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: YearsList,
  argTypes: argTypesOf(YearsList),
  args: { decade: "2026-01-15" },
} satisfies ComponentMeta<typeof YearsList>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

function enabled(buttons: readonly HTMLElement[]): (string | null)[] {
  return buttons
    .filter((button) => !button.matches(":disabled"))
    .map(({ textContent }) => textContent);
}

export const Default: Story = {
  args: { fullWidth: false, withCellSpacing: true },
  play: async ({ canvas }) => {
    const buttons = canvas.getAllByRole("button");
    await expect(buttons).toHaveLength(10);
    await expect(buttons.filter(({ tabIndex }) => tabIndex === 0)).toHaveLength(1);
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBeLessThan(300);
    await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0.5px" });
  },
};

export const NoCellSpacing: Story = {
  args: { withCellSpacing: false },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("cell")[0]).toHaveStyle({ padding: "0px" });
  },
};

const chosen = fn();

export const Selectable: Story = {
  render: (args) => {
    const [selected, setSelected] = createSignal("");
    return (
      <YearsList
        {...args}
        getYearControlProps={(date) => ({
          selected: date === selected(),
          onClick: () => {
            setSelected(date);
            chosen(date);
          },
        })}
      />
    );
  },
  play: async ({ canvas }) => {
    chosen.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "2024" }));
    await expect(chosen).toHaveBeenCalledExactlyOnceWith("2024-01-01");
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("2024");
  },
};

export const Bounds: Story = {
  args: { minDate: "2022-05-20", maxDate: "2027-05-20" },
  play: async ({ canvas }) => {
    await expect(enabled(canvas.getAllByRole("button"))).toEqual([
      "2022",
      "2023",
      "2024",
      "2025",
      "2026",
      "2027",
    ]);
  },
};

export const Localized: Story = {
  args: { locale: "ja", yearsListFormat: "MMMM YYYY" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0]).toHaveTextContent("1月 2020");
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0].getBoundingClientRect().height).toBe(48);
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "480px" }}>
      <YearsList {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBe(480);
  },
};
