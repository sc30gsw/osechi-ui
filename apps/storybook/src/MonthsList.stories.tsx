import { MonthsList } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: MonthsList,
  argTypes: argTypesOf(MonthsList),
  args: { year: "2026-01-15" },
} satisfies ComponentMeta<typeof MonthsList>;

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
    await expect(buttons).toHaveLength(12);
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
      <MonthsList
        {...args}
        getMonthControlProps={(date) => ({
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
    await userEvent.click(canvas.getByRole("button", { name: "Mar" }));
    await expect(chosen).toHaveBeenCalledExactlyOnceWith("2026-03-01");
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("Mar");
  },
};

export const Bounds: Story = {
  args: { minDate: "2026-03-20", maxDate: "2026-09-20" },
  play: async ({ canvas }) => {
    await expect(enabled(canvas.getAllByRole("button"))).toEqual([
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
    ]);
  },
};

export const Localized: Story = {
  args: { locale: "ja", monthsListFormat: "MMMM YYYY" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("button")[0]).toHaveTextContent("1月 2026");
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
      <MonthsList {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBe(480);
  },
};
