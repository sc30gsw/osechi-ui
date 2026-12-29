import { MiniCalendar } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, userEvent } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: MiniCalendar,
  argTypes: argTypesOf(MiniCalendar),
  args: {
    defaultDate: "2026-01-12",
    onChange: fn(),
    onDateChange: fn(),
    onNext: fn(),
    onPrevious: fn(),
  },
} satisfies ComponentMeta<typeof MiniCalendar>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

function daysOf(buttons: readonly HTMLElement[]): HTMLElement[] {
  return buttons.filter((button) => button.hasAttribute("aria-pressed"));
}

function texts(buttons: readonly HTMLElement[]): (string | null)[] {
  return daysOf(buttons).map(({ textContent }) => textContent);
}

function disabled(buttons: readonly HTMLElement[]): (string | null)[] {
  return texts(buttons.filter((button) => button.matches(":disabled")));
}

export const Default: Story = {
  args: { numberOfDays: 7, monthLabelFormat: "MMM", size: "sm" },
  play: async ({ args, canvas }) => {
    await expect(texts(canvas.getAllByRole("button"))).toEqual([
      "Jan 12",
      "Jan 13",
      "Jan 14",
      "Jan 15",
      "Jan 16",
      "Jan 17",
      "Jan 18",
    ]);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(args.onNext).toHaveBeenCalledOnce();
    await expect(args.onDateChange).toHaveBeenLastCalledWith("2026-01-19");
    await expect(texts(canvas.getAllByRole("button"))[0]).toBe("Jan 19");
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await expect(args.onPrevious).toHaveBeenCalledOnce();
    await expect(args.onDateChange).toHaveBeenLastCalledWith("2026-01-12");
    await userEvent.click(canvas.getByRole("button", { name: "Jan 14, 14 January 2026" }));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("2026-01-14");
  },
};

export const Selectable: Story = {
  args: { value: "2026-01-13" },
  render: (args) => {
    const [chosen, setChosen] = createSignal(args.value);
    return (
      <MiniCalendar
        {...args}
        value={chosen()}
        onChange={(date) => {
          setChosen(date);
          args.onChange?.(date);
        }}
      />
    );
  },
  play: async ({ args, canvas }) => {
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("Jan 13");
    await userEvent.click(canvas.getByRole("button", { name: "Jan 16, 16 January 2026" }));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("2026-01-16");
    await expect(canvas.getByRole("button", { pressed: true })).toHaveTextContent("Jan 16");
  },
};

export const HeldByTheApp: Story = {
  args: { date: "2026-02-26" },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(args.onDateChange).toHaveBeenCalledExactlyOnceWith("2026-03-05");
    await expect(texts(canvas.getAllByRole("button"))[0]).toBe("Feb 26");
  },
};

export const OwnNames: Story = {
  args: {
    getDayAriaLabel: (date) =>
      Temporal.PlainDate.from(date).toLocaleString("en", {
        weekday: "long",
        month: "short",
        day: "numeric",
      }),
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Wednesday, Jan 14" })).toBeVisible();
  },
};

export const Bounds: Story = {
  args: { minDate: "2026-01-14", maxDate: "2026-01-16" },
  play: async ({ canvas }) => {
    await expect(disabled(canvas.getAllByRole("button"))).toEqual([
      "Jan 12",
      "Jan 13",
      "Jan 17",
      "Jan 18",
    ]);
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const ThreeDays: Story = {
  args: { numberOfDays: 3 },
  play: async ({ args, canvas }) => {
    await expect(texts(canvas.getAllByRole("button"))).toEqual(["Jan 12", "Jan 13", "Jan 14"]);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(args.onDateChange).toHaveBeenCalledExactlyOnceWith("2026-01-15");
  },
};

export const Localized: Story = {
  args: { locale: "de", monthLabelFormat: "MMMM", numberOfDays: 3 },
  play: async ({ canvas }) => {
    await expect(texts(canvas.getAllByRole("button"))[0]).toBe("Januar 12");
  },
};

export const MarkedDays: Story = {
  args: {
    getDayProps: (date) =>
      date === "2026-01-14" ? { disabled: true, title: "Closed" } : undefined,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByTitle("Closed")).toBeDisabled();
    await expect(disabled(canvas.getAllByRole("button"))).toEqual(["Jan 14"]);
  },
};

export const Weekends: Story = {
  args: {
    styles: { dayMonth: { opacity: 1 } },
    getDayProps: (date) =>
      ["2026-01-17", "2026-01-18"].includes(date)
        ? { style: { color: "var(--osechi-color-red-9)" } }
        : undefined,
  },
  play: async ({ canvas }) => {
    const coloured = daysOf(canvas.getAllByRole("button")).filter((day) => day.style.color);
    await expect(texts(coloured)).toEqual(["Jan 17", "Jan 18"]);
  },
};

export const OwnControls: Story = {
  args: {
    previousControlProps: { "aria-label": "Earlier days", children: "«" },
    nextControlProps: { "aria-label": "Later days", children: "»" },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Earlier days" })).toHaveTextContent("«");
    await expect(canvas.getByRole("button", { name: "Later days" })).toHaveTextContent("»");
  },
};

export const Large: Story = {
  args: { size: "xl" },
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "Next" });
    await expect(next.getBoundingClientRect().width).toBe(40);
    await expect(next).toHaveStyle({ fontSize: "20px" });
  },
};
