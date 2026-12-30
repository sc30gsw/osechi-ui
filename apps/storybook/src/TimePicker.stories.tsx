import { Button, IconButton } from "@osechi/core";
import { createTimePicker, getTimeRange, TimePicker } from "@osechi/dates";
import { argTypesOf } from "virtual:story-controls";
import { createSignal } from "solid-js";
import { expect, fn, screen, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Start";

const fieldNames = {
  hoursInputLabel: "Hours",
  minutesInputLabel: "Minutes",
  secondsInputLabel: "Seconds",
  amPmInputLabel: "Day period",
};

const meta = {
  component: TimePicker,
  argTypes: argTypesOf(TimePicker),
  args: { "aria-label": name, ...fieldNames },
} satisfies ComponentMeta<typeof TimePicker>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Too early", success: "Looks good", role: "group", name });

const fieldStories = fieldStoriesOf("group", { label: "Start time", error: "Too early" });

const group = (canvas: Canvas) => canvas.getByRole("group", { name });

const hours = (canvas: Canvas) => canvas.getByRole("spinbutton", { name: "Hours" });

const minutes = (canvas: Canvas) => canvas.getByRole("spinbutton", { name: "Minutes" });

const seconds = (canvas: Canvas) => canvas.getByRole("spinbutton", { name: "Seconds" });

const listed = (list: string, time: string) =>
  screen.findByText(time, { selector: `[role="group"][aria-label="${list}"] button` });

export const Typed: Story = {
  args: { onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("0930");
    await expect(hours(canvas)).toHaveValue("09");
    await expect(minutes(canvas)).toHaveValue("30");
    await expect(args.onChange).toHaveBeenLastCalledWith("09:30");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "10:00", onChange: fn() },
  render: (args) => {
    const [time, setTime] = createSignal(args.value);
    return (
      <TimePicker
        {...args}
        value={time()}
        onChange={(chosen) => {
          setTime(chosen);
          args.onChange?.(chosen);
        }}
      />
    );
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowUp}{ArrowRight}{ArrowUp}");
    await expect(args.onChange).toHaveBeenLastCalledWith("11:01");
  },
};

export const TwelveHours: Story = {
  args: { format: "12h", defaultValue: "18:30", amPmLabels: { am: "a.m.", pm: "p.m." } },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toHaveValue("06");
    await expect(canvas.getByLabelText("Day period")).toHaveValue("p.m.");
  },
};

export const TwentyFourHours: Story = {
  args: { format: "24h", defaultValue: "18:30" },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toHaveValue("18");
  },
};

export const WithSeconds: Story = {
  args: { withSeconds: true, defaultValue: "10:30:15", secondsStep: 5 },
  play: async ({ canvas }) => {
    await userEvent.click(seconds(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await expect(seconds(canvas)).toHaveValue("20");
  },
};

export const WithoutSeconds: Story = {
  args: { withSeconds: false, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("spinbutton")).toHaveLength(2);
  },
};

export const Duration: Story = {
  args: { type: "duration", defaultValue: "125:15", minHoursDigits: 3 },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await expect(hours(canvas)).toHaveValue("126");
  },
};

export const TimeOfTheDay: Story = {
  args: { type: "time", defaultValue: "23:00" },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await expect(hours(canvas)).toHaveValue("23");
  },
};

export const WithDropdown: Story = {
  args: { withDropdown: true, minutesStep: 15, onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.click(await listed("Hours", "09"));
    await userEvent.click(await listed("Minutes", "45"));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("09:45");
  },
};

export const WithoutDropdown: Story = {
  args: { withDropdown: false },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await expect(screen.queryByText("09")).toBeNull();
  },
};

export const ReversedLists: Story = {
  args: { withDropdown: true, reverseTimeControlsList: true, maxDropdownContentHeight: 120 },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const last = await listed("Hours", "23");
    await expect(last.previousElementSibling).toBeNull();
  },
};

export const ListsInOrder: Story = {
  args: { withDropdown: true, reverseTimeControlsList: false },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const first = await listed("Hours", "00");
    await expect(first.previousElementSibling).toBeNull();
  },
};

export const Presets: Story = {
  args: {
    withDropdown: true,
    presets: ["09:00", "12:00", "18:30"],
    closeDropdownOnPresetSelect: true,
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.click(await screen.findByRole("button", { name: "18:30" }));
    await expect(hours(canvas)).toHaveValue("18");
    await waitFor(() => expect(screen.queryByRole("button", { name: "18:30" })).toBeNull());
  },
};

export const PresetGroups: Story = {
  args: {
    withDropdown: true,
    closeDropdownOnPresetSelect: false,
    presets: [
      { label: "Morning", values: ["09:00", "10:00"] },
      { label: "Evening", values: ["18:00", "19:00"] },
    ],
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.click(await screen.findByRole("button", { name: "19:00" }));
    await expect(screen.getByText("Evening")).toBeVisible();
  },
};

const openLabel = "Choose from a list";

export const DropdownHeldByTheApp: Story = {
  args: { withDropdown: true, onChange: fn() },
  render: (args) => {
    const [opened, setOpened] = createSignal(false);
    return (
      <TimePicker
        {...args}
        onChange={(time) => {
          args.onChange?.(time);
          setOpened(false);
        }}
        popoverProps={{ opened: opened(), onChange: (next) => setOpened(next) }}
        rightSection={
          <IconButton aria-label={openLabel} variant="subtle" onClick={() => setOpened(true)}>
            ▾
          </IconButton>
        }
        rightSectionPointerEvents="all"
      />
    );
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await expect(screen.queryByText("09")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: openLabel }));
    await userEvent.click(await listed("Hours", "09"));
    await userEvent.click(await listed("Minutes", "45"));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("09:45");
    await waitFor(() => expect(screen.queryByText("09")).toBeNull());
  },
};

const dropdownOf = async (time: string) => {
  const dropdown = (await listed("Hours", time)).closest<HTMLElement>("[popover]");
  if (dropdown === null) throw new Error("The list of the hours is in no dropdown.");
  return dropdown.getBoundingClientRect();
};

export const DropdownAbove: Story = {
  args: {
    withDropdown: true,
    popoverProps: { position: "top-start", middlewares: { flip: false, shift: false } },
    mt: 240,
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const { top } = group(canvas).getBoundingClientRect();
    await waitFor(async () => {
      const dropdown = await dropdownOf("00");
      await expect(dropdown.height).toBeGreaterThan(0);
      await expect(top - dropdown.bottom).toBeGreaterThanOrEqual(0);
      await expect(top - dropdown.bottom).toBeLessThan(40);
    });
  },
};

export const DropdownAsWideAsTheFields: Story = {
  args: { withDropdown: true, format: "12h", withSeconds: true, popoverProps: { width: "target" } },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const { width } = group(canvas).getBoundingClientRect();
    await waitFor(async () => expect((await dropdownOf("12")).width).toBeCloseTo(width, 0));
  },
};

export const PresetsFromARange: Story = {
  args: {
    withDropdown: true,
    presets: getTimeRange({ startTime: "06:00", endTime: "18:00", interval: "01:30" }),
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.click(await screen.findByRole("button", { name: "07:30" }));
    await expect(hours(canvas)).toHaveValue("07");
    await expect(screen.getByRole("button", { name: "18:00" })).toBeVisible();
  },
};

export const PastedInAnotherNotation: Story = {
  args: {
    pasteSplit: ({ time }) => {
      const [hour, minute] = time.split("h").map(Number);
      return hour === undefined || minute === undefined
        ? null
        : { hours: hour, minutes: minute, seconds: null, amPm: null };
    },
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.paste("18h45");
    await expect(hours(canvas)).toHaveValue("18");
    await expect(minutes(canvas)).toHaveValue("45");
  },
};

export const FocusEntersAndLeaves: Story = {
  args: { onFocus: fn(), onBlur: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowRight}");
    await expect(minutes(canvas)).toHaveFocus();
    await expect(args.onFocus).toHaveBeenCalledOnce();
    await expect(args.onBlur).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(args.onBlur).toHaveBeenCalledOnce();
  },
};

export const RefsOfTheFields: Story = {
  args: {
    withSeconds: true,
    format: "12h",
    hoursRef: fn(),
    minutesRef: fn(),
    secondsRef: fn(),
    amPmRef: fn(),
  },
  play: async ({ args, canvas }) => {
    await expect(args.hoursRef).toHaveBeenCalledExactlyOnceWith(hours(canvas));
    await expect(args.minutesRef).toHaveBeenCalledExactlyOnceWith(minutes(canvas));
    await expect(args.secondsRef).toHaveBeenCalledExactlyOnceWith(seconds(canvas));
    await expect(args.amPmRef).toHaveBeenCalledExactlyOnceWith(canvas.getByLabelText("Day period"));
  },
};

export const PropsOfTheFields: Story = {
  args: {
    withSeconds: true,
    format: "12h",
    inputSize: "20",
    hoursInputProps: { title: "Hours of the start" },
    minutesInputProps: { title: "Minutes of the start" },
    secondsInputProps: { title: "Seconds of the start" },
    amPmSelectProps: { title: "Half of the day" },
  },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toHaveAttribute("title", "Hours of the start");
    await expect(minutes(canvas)).toHaveAttribute("title", "Minutes of the start");
    await expect(seconds(canvas)).toHaveAttribute("title", "Seconds of the start");
    await expect(canvas.getByLabelText("Day period")).toHaveAttribute("title", "Half of the day");
  },
};

export const InAForm: Story = {
  args: {
    name: "start",
    form: "booking",
    hiddenInputProps: { id: "start-time" },
    defaultValue: "09:30",
  },
  render: (args) => (
    <>
      <form id="booking" aria-label="Booking" />
      <TimePicker {...args} />
    </>
  ),
  play: async ({ canvas }) => {
    const form = canvas.getByRole<HTMLFormElement>("form", { name: "Booking" });
    await expect(new FormData(form).get("start")).toBe("09:30");
    await expect(form.elements.namedItem("start")).toHaveAttribute("id", "start-time");
  },
};

export const EveryThirdHour: Story = {
  args: {
    withDropdown: true,
    hoursStep: 3,
    popoverProps: { withArrow: true },
    scrollAreaProps: { type: "always" },
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const first = await listed("Hours", "00");
    await expect(first.nextElementSibling).toHaveTextContent("03");
  },
};

export const Limits: Story = {
  args: { min: "10:00", max: "18:00", onChange: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("0930");
    await userEvent.tab();
    await expect(args.onChange).toHaveBeenLastCalledWith("10:00");
  },
};

export const TimesOutsideTheLimits: Story = {
  args: {
    min: "10:00",
    max: "18:00",
    withDropdown: true,
    presets: ["09:00", "10:00", "18:00", "18:30"],
  },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    const early = await screen.findByRole("button", { name: "09:00" });
    await expect(early).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(early);
    await expect(hours(canvas)).toHaveValue("");
    await userEvent.click(screen.getByRole("button", { name: "18:00" }));
    await expect(hours(canvas)).toHaveValue("18");
  },
};

export const HeldFromOutside: Story = {
  render: (args) => {
    const start = createTimePicker({ defaultValue: "09:00" });
    return (
      <>
        <TimePicker {...args} controller={start} />
        <Button variant="default" onClick={() => start.setValue("12:30")}>
          Half past twelve
        </Button>
        <Button variant="default" onClick={() => start.setMinutes(null)}>
          Leave the minutes open
        </Button>
        <Button variant="default" onClick={() => start.focus("minutes")}>
          To the minutes
        </Button>
        <p>{start.getValue() || "No whole time"}</p>
      </>
    );
  },
  play: async ({ canvas }) => {
    const press = (label: string) => userEvent.click(canvas.getByRole("button", { name: label }));
    await press("Half past twelve");
    await expect(hours(canvas)).toHaveValue("12");
    await expect(canvas.getByText("12:30")).toBeVisible();
    await press("Leave the minutes open");
    await expect(minutes(canvas)).toHaveValue("");
    await expect(canvas.getByText("No whole time")).toBeVisible();
    await press("To the minutes");
    await expect(minutes(canvas)).toHaveFocus();
  },
};

export const Clearable: Story = {
  args: {
    clearable: true,
    defaultValue: "10:30",
    clearButtonProps: { "aria-label": "Clear" },
    onChange: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(args.onChange).toHaveBeenCalledExactlyOnceWith("");
    await expect(canvas.queryByRole("button", { name: "Clear" })).toBeNull();
  },
};

export const NotClearable: Story = {
  args: { clearable: false, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};

const clearing = {
  clearable: true,
  defaultValue: "10:30",
  clearButtonProps: { "aria-label": "Clear" },
  rightSection: "R",
};

export const ClearButtonAndSection: Story = {
  args: { ...clearing, clearSectionMode: "both" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
    await expect(canvas.getByText("R")).toBeVisible();
  },
};

export const SectionAlone: Story = {
  args: { ...clearing, clearSectionMode: "rightSection" },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole("button")).toBeNull();
    await expect(canvas.getByText("R")).toBeVisible();
  },
};

export const ClearButtonAlone: Story = {
  args: { ...clearing, clearSectionMode: "clear" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
    await expect(canvas.queryByText("R")).toBeNull();
  },
};

const loader = (canvasElement: HTMLElement) => canvasElement.querySelector(".osechi-Loader-root");

export const LoadingBesideTheClearButton: Story = {
  args: { ...clearing, loading: true },
  play: async ({ canvas, canvasElement }) => {
    await expect(loader(canvasElement)).toBeVisible();
    await expect(canvas.queryByText("R")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(hours(canvas)).toHaveValue("");
    await expect(loader(canvasElement)).toBeVisible();
  },
};

export const LoadingWithTheClearButtonAlone: Story = {
  args: { ...clearing, clearSectionMode: "clear", loading: true },
  play: async ({ canvas, canvasElement }) => {
    await expect(loader(canvasElement)).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
    await expect(loader(canvasElement)).toBeVisible();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await expect(hours(canvas)).toHaveValue("10");
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await userEvent.click(hours(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await expect(hours(canvas)).toHaveValue("11");
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false, defaultValue: "10:30" },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toBeEnabled();
  },
};

export const Placeholders: Story = {
  args: {
    withSeconds: true,
    hoursPlaceholder: "hh",
    minutesPlaceholder: "mm",
    secondsPlaceholder: "ss",
  },
  play: async ({ canvas }) => {
    await expect(hours(canvas)).toHaveAttribute("placeholder", "hh");
    await expect(seconds(canvas)).toHaveAttribute("placeholder", "ss");
  },
};

export const Required: Story = {
  args: { label: "Start time", required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const NotRequired: Story = {
  args: { label: "Start time", required: false },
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

export const Multiline: Story = { ...input.Multiline, play: input.Multiline.play };

export const SingleLine: Story = { ...input.SingleLine, play: input.SingleLine.play };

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
    await expect(canvas.getByTestId("container")).toContainElement(group(canvas));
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
