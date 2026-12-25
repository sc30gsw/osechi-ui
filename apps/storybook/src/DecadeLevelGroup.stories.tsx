import { DecadeLevelGroup } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { turnsDisabled } from "#/calendar-header-plays.ts";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  expectPlainLevel,
  focusedElement,
  namedHeader,
  noCellSpacing,
} from "#/date-level-plays.ts";

const meta = {
  component: DecadeLevelGroup,
  argTypes: argTypesOf(DecadeLevelGroup),
  args: { decade: "2026-03-14" },
} satisfies ComponentMeta<typeof DecadeLevelGroup>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    previousDisabled: false,
    nextDisabled: false,
    numberOfColumns: 1,
    withCellSpacing: true,
    fullWidth: false,
    size: "sm",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
    await expect(canvas.getAllByRole("button")).toHaveLength(12);
    await expectPlainLevel({ canvas });
  },
};

export const TurnsDisabled: Story = { args: turnsDisabled.args, play: turnsDisabled.play };

const named = namedHeader("2020 – 2029");

export const NamedHeader: Story = { args: named.args, play: named.play };

export const NoCellSpacing: Story = { args: noCellSpacing.args, play: noCellSpacing.play };

const pressed = fn();

export const Presses: Story = {
  args: {
    onPrevious: () => pressed("previous"),
    onNext: () => pressed("next"),
    getYearControlProps: (date) => ({
      selected: date === "2026-01-01",
      onClick: () => pressed(date),
    }),
  },
  play: async ({ canvas, userEvent }) => {
    pressed.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "2026", pressed: true }));
    await expect(pressed.mock.calls.flat()).toEqual(["previous", "next", "2026-01-01"]);
  },
};

export const Limits: Story = {
  args: { minDate: "2026-03-10", maxDate: "2026-03-25" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};

export const Japanese: Story = {
  args: { locale: "ja" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2026")).toBeVisible();
  },
};

export const FullWidth: Story = {
  args: { fullWidth: true },
  render: (args) => (
    <div style={{ width: "560px" }}>
      <DecadeLevelGroup {...args} />
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("table").getBoundingClientRect().width).toBe(560);
  },
};

export const Large: Story = {
  args: { size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Next" })).toHaveStyle({ height: "48px" });
  },
};

export const CustomLabel: Story = {
  args: { decadeLabelFormat: (first, last) => `${first.slice(0, 4)} to ${last.slice(0, 4)}` },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2020 to 2029")).toBeVisible();
  },
};

export const Formats: Story = {
  args: { yearsListFormat: "YY" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "26" })).toBeVisible();
  },
};

export const TwoColumns: Story = {
  args: { numberOfColumns: 2, levelControlAriaLabel: (page) => `Choose a level, ${page}` },
  play: async ({ canvas, userEvent }) => {
    const level = (date: string) => canvas.getByLabelText(`Choose a level, ${date}`);
    await expect(level("2026-03-14")).toHaveTextContent("2020 – 2029");
    await expect(level("2036-03-14")).toHaveTextContent("2030 – 2039");
    await expect(canvas.getAllByRole("button", { name: "Next" })).toHaveLength(1);
    canvas.getAllByRole("button", { name: "2029" })[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getAllByRole("table")[1]).toContainElement(focusedElement());
    await expect(focusedElement()).toHaveTextContent("2030");
  },
};

export const KeysTurnThePage: Story = {
  render: (args) => {
    const [decade, setDecade] = createSignal("2026-03-14");
    const turnBy = (months: number) => () =>
      setDecade((shown) => Temporal.PlainDate.from(shown).add({ months }).toString());
    return (
      <DecadeLevelGroup
        {...args}
        decade={decade()}
        onPrevious={turnBy(-120)}
        onNext={turnBy(120)}
      />
    );
  },
  play: async ({ canvas, userEvent }) => {
    canvas.getByRole("button", { name: "2029" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(canvas.getByText("2030 – 2039")).toBeVisible();
    await expect(focusedElement()).toHaveTextContent("2030");
    await userEvent.keyboard("{ArrowLeft}");
    await expect(canvas.getByText("2020 – 2029")).toBeVisible();
    await expect(focusedElement()).toHaveTextContent("2029");
  },
};
