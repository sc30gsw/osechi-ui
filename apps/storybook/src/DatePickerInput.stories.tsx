import { createDatePickerInput, DatePickerInput } from "@osechi/dates";
import { Button } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { calendarStoriesOf } from "#/calendar-stories.tsx";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  clearsBesideALoader,
  fieldStoriesOf,
  inputStories,
  pointerEventsOf,
} from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import { pickerInputStories } from "#/picker-input-plays.ts";
import { openedAs, openedPicker, playOf } from "#/opened-picker.ts";
import * as picked from "#/src/DatePicker.stories.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const name = "When";

const meta = {
  component: DatePickerInput,
  argTypes: argTypesOf(DatePickerInput),
  args: { "aria-label": name, defaultDate: "2026-03-14" },
} satisfies ComponentMeta<typeof DatePickerInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

const picker = pickerInputStories({
  name,
  periods: [
    { control: "10 March 2026", text: "March 10, 2026", date: "2026-03-10" },
    { control: "12 March 2026", text: "March 12, 2026", date: "2026-03-12" },
  ],
  range: "March 10, 2026 – March 12, 2026",
});

const pages = calendarStoriesOf((props) => <DatePickerInput {...openedPicker} {...props} />);

const input = inputStories({ error: "Too early", success: "Looks good", role: null, name });

const fieldStories = fieldStoriesOf(null, { label: "Arrival", error: "Too early" });

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Picked: Story = { ...picker.Picked, play: picker.Picked.play };

export const Held: Story = { ...picker.Held, play: picker.Held.play };

export const StaysOpen: Story = { ...picker.StaysOpen, play: picker.StaysOpen.play };

export const ClosesOnceARangeIsPicked: Story = {
  ...picker.ClosesOnceARangeIsPicked,
  play: picker.ClosesOnceARangeIsPicked.play,
};

export const InOrder: Story = { ...picker.InOrder, play: picker.InOrder.play };

export const AsPicked: Story = { ...picker.AsPicked, play: picker.AsPicked.play };

export const InAModal: Story = { ...picker.InAModal, play: picker.InAModal.play };

export const EachPressInAModal: Story = {
  ...picker.EachPressInAModal,
  play: picker.EachPressInAModal.play,
};

export const Formatted: Story = { ...picker.Formatted, play: picker.Formatted.play };

export const InOtherWords: Story = { ...picker.InOtherWords, play: picker.InOtherWords.play };

export const Clearable: Story = { ...picker.Clearable, play: picker.Clearable.play };

export const NotClearable: Story = { ...picker.NotClearable, play: picker.NotClearable.play };

export const SectionAlone: Story = { ...picker.SectionAlone, play: picker.SectionAlone.play };

export const ClearButtonAlone: Story = {
  ...picker.ClearButtonAlone,
  play: picker.ClearButtonAlone.play,
};

export const ReadOnly: Story = { ...picker.ReadOnly, play: picker.ReadOnly.play };

export const NotReadOnly: Story = { ...picker.NotReadOnly, play: picker.NotReadOnly.play };

export const InAForm: Story = { ...picker.InAForm, play: picker.InAForm.play };

export const OpenedByTheApp: Story = {
  render: (args) => {
    const controller = createDatePickerInput({ defaultDate: "2026-03-14" });
    return (
      <>
        <Button onClick={() => controller.openDropdown()}>Open it</Button>
        <DatePickerInput {...args} controller={controller} />
      </>
    );
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Open it" }));
    await drawnIn(await screen.findByRole("dialog"));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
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

export const Deselects: Story = { ...openedAs(picked.Deselects), play: playOf(picked.Deselects) };

export const SeveralDates: Story = {
  ...openedAs(picked.SeveralDates),
  play: playOf(picked.SeveralDates),
};

export const RangeOverTwoMonths: Story = {
  ...openedAs(picked.RangeOverTwoMonths),
  play: playOf(picked.RangeOverTwoMonths),
};

export const RangeOfOneDay: Story = {
  ...openedAs(picked.RangeOfOneDay),
  play: playOf(picked.RangeOfOneDay),
};

export const Presets: Story = { ...openedAs(picked.Presets), play: playOf(picked.Presets) };

export const PresetsOfRanges: Story = {
  ...openedAs(picked.PresetsOfRanges),
  play: playOf(picked.PresetsOfRanges),
};

export const Limits: Story = { ...openedAs(picked.Limits), play: playOf(picked.Limits) };

export const Large: Story = { ...openedAs(picked.Large), play: playOf(picked.Large) };

export const DefaultPages: Story = { ...openedAs(pages.defaults), play: pages.defaults.play };

export const LowestYear: Story = { ...openedAs(pages.lowestYear), play: pages.lowestYear.play };

export const RangeNotOfOne: Story = {
  ...openedAs(picked.RangeNotOfOne),
  play: playOf(picked.RangeNotOfOne),
};

export const TurnsThePage: Story = {
  ...openedAs(pages.turnsThePage),
  play: pages.turnsThePage.play,
};

export const EveryTurn: Story = { ...openedAs(pages.everyTurn), play: pages.everyTurn.play };

export const Picks: Story = { ...openedAs(pages.picks), play: pages.picks.play };

export const HeldPage: Story = { ...pages.heldPage, play: pages.heldPage.play };

export const EveryLevel: Story = { ...pages.everyLevel, play: pages.everyLevel.play };

export const LowestAndHighest: Story = {
  ...openedAs(pages.lowestAndHighest),
  play: pages.lowestAndHighest.play,
};

export const OneLevel: Story = { ...pages.oneLevel, play: pages.oneLevel.play };

export const Columns: Story = { ...openedAs(pages.columns), play: pages.columns.play };

export const YearKeys: Story = { ...openedAs(pages.yearKeys), play: pages.yearKeys.play };

export const NoYearKeys: Story = { ...openedAs(pages.noYearKeys), play: pages.noYearKeys.play };

export const NativeSelects: Story = {
  ...openedAs(pages.nativeSelects),
  play: pages.nativeSelects.play,
};

export const Named: Story = { ...openedAs(pages.named), play: pages.named.play };

export const Japanese: Story = { ...openedAs(pages.japanese), play: pages.japanese.play };

export const FullWidth: Story = {
  args: {
    ...openedPicker,
    fullWidth: true,
    popoverProps: { ...openedPicker.popoverProps, width: "target" },
  },
  play: async ({ canvas }) => {
    const { width } = canvas.getByLabelText(name).getBoundingClientRect();
    await waitFor(() =>
      expect(canvas.getByRole("grid").getBoundingClientRect().width).toBeGreaterThan(width / 2),
    );
  },
};

export const NoCellSpacing: Story = {
  ...openedAs(pages.noCellSpacing),
  play: pages.noCellSpacing.play,
};

export const CustomControls: Story = {
  ...openedAs(pages.customControls),
  play: pages.customControls.play,
};

export const CustomDays: Story = { ...openedAs(pages.customDays), play: pages.customDays.play };

export const EveryFirstDay: Story = {
  ...pages.everyFirstDay,
  play: pages.everyFirstDay.play,
};

export const OutsideDays: Story = { ...openedAs(pages.outsideDays), play: pages.outsideDays.play };

export const NoWeekdays: Story = { ...openedAs(pages.noWeekdays), play: pages.noWeekdays.play };

export const Today: Story = { ...openedAs(pages.today), play: pages.today.play };

export const KeepsThePressedOne: Story = {
  ...openedAs(picked.Default),
  play: playOf(picked.Default),
};

export const FullWidthInTheWindow: Story = {
  args: { ...openedPicker, fullWidth: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("dialog").getBoundingClientRect().width).toBeLessThanOrEqual(
      innerWidth,
    );
  },
};
