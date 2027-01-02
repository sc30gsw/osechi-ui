import { Button } from "@osechi/core";
import { createDateInput, DateInput } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor, type within } from "storybook/test";
import { calendarStoriesOf, expectPlainPage } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import { headerNames } from "#/header-names.ts";
import {
  clearsBesideALoader,
  fieldStoriesOf,
  inputStories,
  pointerEventsOf,
} from "#/input-plays.ts";
import { openedAs, openedInput, playOf } from "#/opened-picker.ts";
import { drawnIn } from "#/popover-plays.ts";
import * as picked from "#/src/DatePicker.stories.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const name = "When";

const meta = {
  component: DateInput,
  argTypes: argTypesOf(DateInput),
  args: { "aria-label": name, defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof DateInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

const pages = calendarStoriesOf((props) => <DateInput {...openedInput} {...props} />);

const input = inputStories({ error: "Too early", success: "Looks good", role: null, name });

const fieldStories = fieldStoriesOf(null, { label: "Arrival", error: "Too early" });

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const field = (canvas: Canvas) => canvas.getByLabelText(name);

const pressed = async (canvas: Canvas, day: string) => {
  await userEvent.click(field(canvas));
  await userEvent.click(await screen.findByRole("button", { name: day }));
};

const opened = async () => drawnIn(await screen.findByRole("grid"));

const closed = () => waitFor(() => expect(screen.queryByRole("grid")).toBeNull());

export const Typed: Story = {
  args: { onChange: fn(), fixOnBlur: true },
  play: async ({ args, canvas }) => {
    await userEvent.type(field(canvas), "March 20, 2026");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-20");
    await userEvent.clear(field(canvas));
    await userEvent.type(field(canvas), "soon");
    await userEvent.tab();
    await expect(field(canvas)).toHaveValue("March 20, 2026");
  },
};

export const KeepsTheText: Story = {
  args: { fixOnBlur: false },
  play: async ({ canvas }) => {
    await userEvent.type(field(canvas), "soon");
    await userEvent.tab();
    await expect(field(canvas)).toHaveValue("soon");
  },
};

export const Picked: Story = {
  args: { onChange: fn(), popoverProps: { shadow: "md" } },
  play: async ({ args, canvas }) => {
    await pressed(canvas, "20 March 2026");
    await closed();
    await expect(field(canvas)).toHaveValue("March 20, 2026");
    await expect(field(canvas)).toHaveFocus();
    await expect(args.onChange).toHaveBeenCalledWith("2026-03-20");
  },
};

export const Emptied: Story = {
  args: {
    clearable: true,
    clearButtonProps: { "aria-label": "Empty it" },
    clearSectionMode: "both",
    rightSection: "R",
    defaultValue: "2026-03-14",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("R")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Empty it" }));
    await expect(field(canvas)).toHaveValue("");
    await expect(canvas.queryByRole("button", { name: "Empty it" })).toBeNull();
  },
};

export const NotClearable: Story = {
  args: { clearable: false, defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await userEvent.clear(field(canvas));
    await userEvent.tab();
    await expect(field(canvas)).toHaveValue("March 14, 2026");
  },
};

export const ClearButtonAlone: Story = {
  args: {
    clearable: true,
    clearButtonProps: { "aria-label": "Empty it" },
    clearSectionMode: "clear",
    rightSection: "R",
    defaultValue: "2026-03-14",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Empty it" })).toBeVisible();
    await expect(canvas.queryByText("R")).toBeNull();
  },
};

export const SectionAlone: Story = {
  args: {
    clearable: true,
    clearSectionMode: "rightSection",
    rightSection: "R",
    defaultValue: "2026-03-14",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("R")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

export const TakenBack: Story = {
  args: { allowDeselect: true, defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await pressed(canvas, "14 March 2026");
    await expect(field(canvas)).toHaveValue("");
  },
};

export const NotTakenBack: Story = {
  args: { allowDeselect: false, defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await pressed(canvas, "14 March 2026");
    await closed();
    await expect(field(canvas)).toHaveValue("March 14, 2026");
  },
};

export const InAnotherFormat: Story = {
  args: { valueFormat: "DD/MM/YYYY", defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveValue("14/03/2026");
    await userEvent.clear(field(canvas));
    await userEvent.type(field(canvas), "02/04/2026");
    await userEvent.tab();
    await expect(field(canvas)).toHaveValue("02/04/2026");
  },
};

export const WithTime: Story = {
  args: { withTime: true, valueFormat: "YYYY-MM-DD HH:mm", onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.type(field(canvas), "2026-03-14 09:30");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-14 09:30:00");
  },
};

export const WithoutTime: Story = {
  args: { withTime: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.type(field(canvas), "2026-03-14 09:30");
    await expect(args.onChange).toHaveBeenLastCalledWith("2026-03-14");
  },
};

export const ReadByTheApp: Story = {
  args: { dateParser: (text) => (text === "spring" ? "2026-03-20" : null) },
  play: async ({ canvas }) => {
    await userEvent.type(field(canvas), "spring");
    await userEvent.tab();
    await expect(field(canvas)).toHaveValue("March 20, 2026");
  },
};

export const Presets: Story = {
  args: { presets: [{ label: "Midsummer", value: "2026-06-21" }] },
  play: async ({ canvas }) => {
    await pressed(canvas, "Midsummer");
    await expect(field(canvas)).toHaveValue("June 21, 2026");
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: "2026-03-14" },
  play: async ({ canvas }) => {
    await userEvent.click(field(canvas));
    await expect(screen.queryByRole("grid")).toBeNull();
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false },
  play: async ({ canvas }) => {
    await userEvent.click(field(canvas));
    await opened();
  },
};

export const InAForm: Story = {
  args: { name: "visit", form: "booking", value: "2026-03-14" },
  play: async ({ canvasElement }) => {
    const sent = canvasElement.querySelector<HTMLInputElement>('input[name="visit"]');
    await expect(sent).toHaveValue("2026-03-14");
    await expect(sent).toHaveAttribute("form", "booking");
  },
};

export const OpenedByTheApp: Story = {
  render: (args) => {
    const controller = createDateInput({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={() => controller.openDropdown()}>Open it</Button>
        <DateInput {...args} controller={controller} />
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open it" }));
    await opened();
  },
};

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const Required: Story = {
  args: { label: "Arrival", required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const NotRequired: Story = {
  args: { label: "Arrival", required: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const Labelled: Story = { ...fieldStories.Labelled, play: fieldStories.Labelled.play };

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const WithSuccess: Story = {
  ...fieldStories.WithSuccess,
  play: fieldStories.WithSuccess.play,
};

export const WithAsterisk: Story = {
  ...fieldStories.WithAsterisk,
  play: fieldStories.WithAsterisk.play,
};

export const WithoutAsterisk: Story = {
  ...fieldStories.WithoutAsterisk,
  play: fieldStories.WithoutAsterisk.play,
};

export const LabelElement: Story = {
  ...fieldStories.LabelElement,
  play: fieldStories.LabelElement.play,
};

export const LabelAsDiv: Story = { ...fieldStories.LabelAsDiv, play: fieldStories.LabelAsDiv.play };

export const DefaultVariant: Story = { ...input.DefaultVariant, play: input.DefaultVariant.play };

export const FilledVariant: Story = { ...input.FilledVariant, play: input.FilledVariant.play };

export const UnstyledVariant: Story = {
  ...input.UnstyledVariant,
  play: input.UnstyledVariant.play,
};

export const LoadingOnTheRight: Story = {
  ...input.LoadingOnTheRight,
  play: input.LoadingOnTheRight.play,
};

export const LoadingBesideTheClearButton: Story = {
  args: { clearable: true, defaultValue: "2026-03-14", loading: true },
  play: clearsBesideALoader,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
};

export const NotLoading: Story = { ...input.NotLoading, play: input.NotLoading.play };

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    size: "lg",
    radius: "xs",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByText("B")).toBeInTheDocument();
  },
};

export const PropsOfTheSectionsAndTheRoot: Story = {
  ...input.PropsOfTheSectionsAndTheRoot,
  play: input.PropsOfTheSectionsAndTheRoot.play,
};

export const PropsOfTheLabelAndTheDescription: Story = {
  ...fieldStories.PropsOfTheLabelAndTheDescription,
  play: fieldStories.PropsOfTheLabelAndTheDescription.play,
};

export const PropsOfTheError: Story = {
  ...fieldStories.PropsOfTheError,
  play: fieldStories.PropsOfTheError.play,
};

export const PropsOfTheSuccess: Story = {
  ...fieldStories.PropsOfTheSuccess,
  play: fieldStories.PropsOfTheSuccess.play,
};

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

export const WithAria: Story = { ...fieldStories.WithAria, play: fieldStories.WithAria.play };

export const WithoutAria: Story = {
  ...fieldStories.WithoutAria,
  play: fieldStories.WithoutAria.play,
};

export const WithErrorStyles: Story = {
  ...input.WithErrorStyles,
  play: input.WithErrorStyles.play,
};

export const WithoutErrorStyles: Story = {
  ...input.WithoutErrorStyles,
  play: input.WithoutErrorStyles.play,
};

export const WithSuccessStyles: Story = {
  ...input.WithSuccessStyles,
  play: input.WithSuccessStyles.play,
};

export const WithoutSuccessStyles: Story = {
  ...input.WithoutSuccessStyles,
  play: input.WithoutSuccessStyles.play,
};

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(canvas.getByLabelText(name));
  },
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial", name),
  play: pointerEventsOf("left", "-moz-initial", name).play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all", name),
  play: pointerEventsOf("left", "all", name).play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto", name),
  play: pointerEventsOf("left", "auto", name).play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill", name),
  play: pointerEventsOf("left", "fill", name).play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit", name),
  play: pointerEventsOf("left", "inherit", name).play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial", name),
  play: pointerEventsOf("left", "initial", name).play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none", name),
  play: pointerEventsOf("left", "none", name).play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted", name),
  play: pointerEventsOf("left", "painted", name).play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert", name),
  play: pointerEventsOf("left", "revert", name).play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer", name),
  play: pointerEventsOf("left", "revert-layer", name).play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke", name),
  play: pointerEventsOf("left", "stroke", name).play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset", name),
  play: pointerEventsOf("left", "unset", name).play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible", name),
  play: pointerEventsOf("left", "visible", name).play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill", name),
  play: pointerEventsOf("left", "visibleFill", name).play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted", name),
  play: pointerEventsOf("left", "visiblePainted", name).play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke", name),
  play: pointerEventsOf("left", "visibleStroke", name).play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial", name),
  play: pointerEventsOf("right", "-moz-initial", name).play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all", name),
  play: pointerEventsOf("right", "all", name).play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto", name),
  play: pointerEventsOf("right", "auto", name).play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill", name),
  play: pointerEventsOf("right", "fill", name).play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit", name),
  play: pointerEventsOf("right", "inherit", name).play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial", name),
  play: pointerEventsOf("right", "initial", name).play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none", name),
  play: pointerEventsOf("right", "none", name).play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted", name),
  play: pointerEventsOf("right", "painted", name).play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert", name),
  play: pointerEventsOf("right", "revert", name).play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer", name),
  play: pointerEventsOf("right", "revert-layer", name).play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke", name),
  play: pointerEventsOf("right", "stroke", name).play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset", name),
  play: pointerEventsOf("right", "unset", name).play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible", name),
  play: pointerEventsOf("right", "visible", name).play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill", name),
  play: pointerEventsOf("right", "visibleFill", name).play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted", name),
  play: pointerEventsOf("right", "visiblePainted", name).play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke", name),
  play: pointerEventsOf("right", "visibleStroke", name).play,
};

export const Limits: Story = {
  ...openedAs(picked.Limits, openedInput),
  play: playOf(picked.Limits),
};

export const Large: Story = { ...openedAs(picked.Large, openedInput), play: playOf(picked.Large) };

export const DefaultPages: Story = {
  args: { ...openedInput, ...pages.defaults.args },
  play: async ({ canvas, userEvent }) => {
    const button = (label: string) => canvas.getByRole("button", { name: label });
    await expectPlainPage(canvas);
    await expect(headerNames(canvas)).toEqual(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]);
    await userEvent.click(button("March 2026"));
    await userEvent.click(button("2026"));
    await userEvent.click(button("2024"));
    await userEvent.click(button("Feb"));
    await expect(button("February 2024")).toBeVisible();
  },
};

export const LowestYear: Story = {
  ...openedAs(pages.lowestYear, openedInput),
  play: pages.lowestYear.play,
};

export const TurnsThePage: Story = {
  ...openedAs(pages.turnsThePage, openedInput),
  play: pages.turnsThePage.play,
};

export const EveryTurn: Story = {
  ...openedAs(pages.everyTurn, openedInput),
  play: pages.everyTurn.play,
};

export const Picks: Story = { ...openedAs(pages.picks, openedInput), play: pages.picks.play };

export const HeldPage: Story = { ...pages.heldPage, play: pages.heldPage.play };

export const EveryLevel: Story = { ...pages.everyLevel, play: pages.everyLevel.play };

export const LowestAndHighest: Story = {
  ...openedAs(pages.lowestAndHighest, openedInput),
  play: pages.lowestAndHighest.play,
};

export const OneLevel: Story = { ...pages.oneLevel, play: pages.oneLevel.play };

export const Columns: Story = { ...openedAs(pages.columns, openedInput), play: pages.columns.play };

export const YearKeys: Story = {
  ...openedAs(pages.yearKeys, openedInput),
  play: pages.yearKeys.play,
};

export const NoYearKeys: Story = {
  ...openedAs(pages.noYearKeys, openedInput),
  play: pages.noYearKeys.play,
};

export const NativeSelects: Story = {
  ...openedAs(pages.nativeSelects, openedInput),
  play: pages.nativeSelects.play,
};

export const Named: Story = { ...openedAs(pages.named, openedInput), play: pages.named.play };

export const Japanese: Story = {
  ...openedAs(pages.japanese, openedInput),
  play: pages.japanese.play,
};

export const NoCellSpacing: Story = {
  ...openedAs(pages.noCellSpacing, openedInput),
  play: pages.noCellSpacing.play,
};

export const CustomControls: Story = {
  ...openedAs(pages.customControls, openedInput),
  play: pages.customControls.play,
};

export const CustomDays: Story = {
  ...openedAs(pages.customDays, openedInput),
  play: pages.customDays.play,
};

export const EveryFirstDay: Story = { ...pages.everyFirstDay, play: pages.everyFirstDay.play };

export const OutsideDays: Story = {
  ...openedAs(pages.outsideDays, openedInput),
  play: pages.outsideDays.play,
};

export const NoWeekdays: Story = {
  ...openedAs(pages.noWeekdays, openedInput),
  play: pages.noWeekdays.play,
};

export const Today: Story = { ...openedAs(pages.today, openedInput), play: pages.today.play };

export const FullWidth: Story = {
  args: {
    ...openedInput,
    fullWidth: true,
    popoverProps: { ...openedInput.popoverProps, width: "target" },
  },
  play: async ({ canvas }) => {
    const { width } = field(canvas).getBoundingClientRect();
    await waitFor(() =>
      expect(canvas.getByRole("grid").getBoundingClientRect().width).toBeGreaterThan(width / 2),
    );
  },
};

export const Placeholder: Story = {
  args: { placeholder: "March 14, 2026" },
  play: async ({ canvas }) => {
    await expect(canvas.getByPlaceholderText("March 14, 2026")).toBe(field(canvas));
  },
};
