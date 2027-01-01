import { NumberInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Price";

const meta = {
  component: NumberInput,
  argTypes: argTypesOf(NumberInput),
  args: { "aria-label": name },
} satisfies ComponentMeta<typeof NumberInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({
  error: "Too short",
  success: "Looks good",
  role: null,
  name,
});

const fieldStories = fieldStoriesOf(null, { label: "New price", error: "Too short" });

const field = (canvas: Canvas) => canvas.getByLabelText(name);

const control = (canvas: Canvas, direction: "up" | "down") => {
  const root = field(canvas).closest(".osechi-NumberInput-root");
  const found = root?.querySelector(`[data-direction="${direction}"]`);
  if (!found) throw new Error(`the field has no control that goes ${direction}.`);
  return found;
};

const placesOfTheControls = (canvas: Canvas) => {
  const root = field(canvas).closest(".osechi-NumberInput-root");
  return [...(root?.querySelectorAll("[data-position]:has([data-direction])") ?? [])].map(
    (section) => section.getAttribute("data-position"),
  );
};

const controlsIn = (canvas: Canvas) =>
  field(canvas).closest(".osechi-NumberInput-root")?.querySelectorAll("[data-direction]").length;

const shows = (args: Story["args"], text: string) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(field(canvas)).toHaveValue(text);
  },
});

const typing = (args: Story["args"], typed: string, shown: string, left: string) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.keyboard(typed);
    await expect(field(canvas)).toHaveValue(shown);
    await userEvent.tab();
    await waitFor(() => expect(field(canvas)).toHaveValue(left));
  },
});

const pressing = (args: Story["args"], keys: string, shown: string) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.keyboard(keys);
    await waitFor(() => expect(field(canvas)).toHaveValue(shown));
  },
});

export const Typed: Story = {
  args: { onChange: fn(), onValueChange: fn(), prefix: "$", thousandSeparator: true },
  play: async ({ args, canvas }) => {
    await userEvent.type(field(canvas), "1234.5");
    await expect(field(canvas)).toHaveValue("$1,234.5");
    await expect(args.onChange).toHaveBeenLastCalledWith(1234.5);
    await expect(args.onValueChange).toHaveBeenLastCalledWith(
      { floatValue: 1234.5, formattedValue: "$1,234.5", value: "1234.5" },
      expect.objectContaining({ source: "event" }),
    );
  },
};

export const Stepped: Story = {
  args: { defaultValue: 5, max: 6, onMaxReached: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.keyboard("{ArrowUp}");
    await waitFor(() => expect(field(canvas)).toHaveValue("6"));
    await expect(control(canvas, "up")).toBeDisabled();
    await expect(args.onMaxReached).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowUp}");
    await expect(args.onMaxReached).toHaveBeenCalled();
  },
};

export const SteppedDown: Story = {
  args: { defaultValue: 1, min: 0, onMinReached: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await waitFor(() => expect(field(canvas)).toHaveValue("0"));
    await expect(args.onMinReached).toHaveBeenCalled();
  },
};

export const Held: Story = {
  args: { defaultValue: 0, max: 5, stepHoldDelay: 100, stepHoldInterval: 20 },
  play: async ({ canvas }) => {
    await userEvent.pointer({ target: control(canvas, "up"), keys: "[MouseLeft>]" });
    await waitFor(() => expect(field(canvas)).toHaveValue("5"));
    await userEvent.pointer({ target: control(canvas, "up"), keys: "[/MouseLeft]" });
  },
};

export const StepsOfTheKeys: Story = {
  ...pressing(
    { defaultValue: 0, step: 2, largeStep: 5, smallStep: 0.1 },
    "{ArrowUp}{PageUp}{Alt>}{ArrowUp}{/Alt}",
    "7.1",
  ),
  play: pressing(
    { defaultValue: 0, step: 2, largeStep: 5, smallStep: 0.1 },
    "{ArrowUp}{PageUp}{Alt>}{ArrowUp}{/Alt}",
    "7.1",
  ).play,
};

export const KeysThatDoNotStep: Story = {
  ...pressing({ defaultValue: 1, withKeyboardEvents: false }, "{ArrowUp}", "1"),
  play: pressing({ defaultValue: 1, withKeyboardEvents: false }, "{ArrowUp}", "1").play,
};

export const KeysThatStep: Story = {
  ...pressing({ defaultValue: 1, withKeyboardEvents: true }, "{ArrowUp}", "2"),
  play: pressing({ defaultValue: 1, withKeyboardEvents: true }, "{ArrowUp}", "2").play,
};

export const StartValue: Story = {
  ...pressing({ startValue: 5 }, "{ArrowUp}", "5"),
  play: pressing({ startValue: 5 }, "{ArrowUp}", "5").play,
};

export const ClampedOnBlur: Story = {
  ...typing({ max: 100, clampBehavior: "blur" }, "150", "150", "100"),
  play: typing({ max: 100, clampBehavior: "blur" }, "150", "150", "100").play,
};

export const ClampedStrictly: Story = {
  ...typing({ max: 100, clampBehavior: "strict" }, "150", "15", "15"),
  play: typing({ max: 100, clampBehavior: "strict" }, "150", "15", "15").play,
};

export const NotClamped: Story = {
  ...typing({ max: 100, clampBehavior: "none" }, "150", "150", "150"),
  play: typing({ max: 100, clampBehavior: "none" }, "150", "150", "150").play,
};

export const Decimals: Story = {
  ...typing({ allowDecimal: true }, "1.50", "1.50", "1.5"),
  play: typing({ allowDecimal: true }, "1.50", "1.50", "1.5").play,
};

export const NoDecimals: Story = {
  ...typing({ allowDecimal: false }, "1.5", "15", "15"),
  play: typing({ allowDecimal: false }, "1.5", "15", "15").play,
};

export const Negative: Story = {
  ...typing({ allowNegative: true }, "-5", "-5", "-5"),
  play: typing({ allowNegative: true }, "-5", "-5", "-5").play,
};

export const NoNegative: Story = {
  ...typing({ allowNegative: false }, "-5", "5", "5"),
  play: typing({ allowNegative: false }, "-5", "5", "5").play,
};

export const LeadingZeros: Story = {
  ...typing({ allowLeadingZeros: true }, "007", "007", "7"),
  play: typing({ allowLeadingZeros: true }, "007", "007", "7").play,
};

export const NoLeadingZeros: Story = {
  ...typing({ allowLeadingZeros: false }, "007", "7", "7"),
  play: typing({ allowLeadingZeros: false }, "007", "7", "7").play,
};

export const LeadingZerosTrimmed: Story = {
  ...typing({ trimLeadingZeroesOnBlur: true }, "007", "007", "7"),
  play: typing({ trimLeadingZeroesOnBlur: true }, "007", "007", "7").play,
};

export const LeadingZerosKept: Story = {
  ...typing({ trimLeadingZeroesOnBlur: false }, "007", "007", "007"),
  play: typing({ trimLeadingZeroesOnBlur: false }, "007", "007", "007").play,
};

export const OwnDecimalSeparators: Story = {
  ...typing({ allowedDecimalSeparators: ["'"] }, "1'5", "1.5", "1.5"),
  play: typing({ allowedDecimalSeparators: ["'"] }, "1'5", "1.5", "1.5").play,
};

export const OnlyAllowedNumbers: Story = {
  ...typing({ isAllowed: ({ floatValue = 0 }) => floatValue < 10 }, "12", "1", "1"),
  play: typing({ isAllowed: ({ floatValue = 0 }) => floatValue < 10 }, "12", "1", "1").play,
};

const selecting = (selectAllOnFocus: boolean, selected: string) => ({
  args: { defaultValue: 12, selectAllOnFocus },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    const input = field(canvas) as HTMLInputElement;
    await userEvent.click(input);
    await new Promise((resolve) => setTimeout(resolve));
    const { value, selectionStart, selectionEnd } = input;
    await expect(value.slice(selectionStart ?? 0, selectionEnd ?? 0)).toBe(selected);
  },
});

export const AllSelectedOnFocus: Story = {
  ...selecting(true, "12"),
  play: selecting(true, "12").play,
};

export const NotSelectedOnFocus: Story = {
  ...selecting(false, ""),
  play: selecting(false, "").play,
};

export const Grouped: Story = {
  ...shows({ defaultValue: 1234567, thousandSeparator: true }, "1,234,567"),
  play: shows({ defaultValue: 1234567, thousandSeparator: true }, "1,234,567").play,
};

export const NotGrouped: Story = {
  ...shows({ defaultValue: 1234567, thousandSeparator: false }, "1234567"),
  play: shows({ defaultValue: 1234567, thousandSeparator: false }, "1234567").play,
};

export const GroupedInThousands: Story = {
  ...shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "thousand" },
    "1,234,567",
  ),
  play: shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "thousand" },
    "1,234,567",
  ).play,
};

export const GroupedInLakhs: Story = {
  ...shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "lakh" },
    "12,34,567",
  ),
  play: shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "lakh" },
    "12,34,567",
  ).play,
};

export const GroupedInWan: Story = {
  ...shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "wan" },
    "123,4567",
  ),
  play: shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "wan" },
    "123,4567",
  ).play,
};

export const InNoGroups: Story = {
  ...shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "none" },
    "1234567",
  ),
  play: shows(
    { defaultValue: 1234567, thousandSeparator: true, thousandsGroupStyle: "none" },
    "1234567",
  ).play,
};

export const FixedDecimals: Story = {
  ...shows(
    { defaultValue: 5, decimalScale: 2, fixedDecimalScale: true, prefix: "$", suffix: " each" },
    "$5.00 each",
  ),
  play: shows(
    { defaultValue: 5, decimalScale: 2, fixedDecimalScale: true, prefix: "$", suffix: " each" },
    "$5.00 each",
  ).play,
};

export const DecimalsNotFixed: Story = {
  ...shows({ defaultValue: 5, decimalScale: 2, fixedDecimalScale: false }, "5"),
  play: shows({ defaultValue: 5, decimalScale: 2, fixedDecimalScale: false }, "5").play,
};

export const EuropeanSeparators: Story = {
  ...shows({ defaultValue: 1234.5, decimalSeparator: ",", thousandSeparator: "." }, "1.234,5"),
  play: shows({ defaultValue: 1234.5, decimalSeparator: ",", thousandSeparator: "." }, "1.234,5")
    .play,
};

export const PlainDigits: Story = {
  ...shows(
    {
      defaultValue: "1.234",
      valueIsNumericString: true,
      decimalSeparator: ",",
      thousandSeparator: ".",
    },
    "1,234",
  ),
  play: shows(
    {
      defaultValue: "1.234",
      valueIsNumericString: true,
      decimalSeparator: ",",
      thousandSeparator: ".",
    },
    "1,234",
  ).play,
};

export const FormattedText: Story = {
  ...shows(
    {
      defaultValue: "1.234",
      valueIsNumericString: false,
      decimalSeparator: ",",
      thousandSeparator: ".",
    },
    "1.234",
  ),
  play: shows(
    {
      defaultValue: "1.234",
      valueIsNumericString: false,
      decimalSeparator: ",",
      thousandSeparator: ".",
    },
    "1.234",
  ).play,
};

export const HeldByTheApp: Story = {
  ...pressing({ value: 5 }, "{ArrowUp}", "5"),
  play: pressing({ value: 5 }, "{ArrowUp}", "5").play,
};

export const SteppedFromOutside: Story = {
  args: { defaultValue: 1, handlersRef: fn() },
  play: async ({ args, canvas }) => {
    await expect(args.handlersRef).toHaveBeenCalledWith({
      increment: expect.any(Function),
      decrement: expect.any(Function),
    });
    await expect(field(canvas)).toHaveValue("1");
  },
};

const withControls = (args: Story["args"], count: number) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(controlsIn(canvas)).toBe(count);
  },
});

const placed = (args: Story["args"], places: readonly string[]) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(placesOfTheControls(canvas)).toEqual(places);
  },
});

export const ControlsAtTheEnd: Story = {
  ...placed({ controlsPosition: "right" }, ["right"]),
  play: placed({ controlsPosition: "right" }, ["right"]).play,
};

export const ControlsOnTheSides: Story = {
  ...placed({ controlsPosition: "sides", defaultValue: 5 }, ["left", "right"]),
  play: placed({ controlsPosition: "sides", defaultValue: 5 }, ["left", "right"]).play,
};

export const WithControls: Story = {
  ...withControls({ hideControls: false }, 2),
  play: withControls({ hideControls: false }, 2).play,
};

export const WithoutControls: Story = {
  ...withControls({ hideControls: true }, 0),
  play: withControls({ hideControls: true }, 0).play,
};

const typed = (type: "text" | "tel" | "password") => ({
  args: { type, defaultValue: 5 },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(field(canvas)).toHaveAttribute("type", type);
  },
});

export const TypeText: Story = { ...typed("text"), play: typed("text").play };

export const TypeTel: Story = { ...typed("tel"), play: typed("tel").play };

export const TypePassword: Story = { ...typed("password"), play: typed("password").play };

const sized = (size: "xs" | "sm" | "md" | "lg" | "xl", width: number) => ({
  args: { size, defaultValue: 5 },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(control(canvas, "up").getBoundingClientRect().width).toBe(width);
  },
});

export const SizeXs: Story = { ...sized("xs", 24), play: sized("xs", 24).play };

export const SizeSm: Story = { ...sized("sm", 28), play: sized("sm", 28).play };

export const SizeMd: Story = { ...sized("md", 32), play: sized("md", 32).play };

export const SizeLg: Story = { ...sized("lg", 36), play: sized("lg", 36).play };

export const SizeXl: Story = { ...sized("xl", 40), play: sized("xl", 40).play };

export const Disabled: Story = { ...input.Disabled, play: input.Disabled.play };

export const Enabled: Story = { ...input.Enabled, play: input.Enabled.play };

export const Labelled: Story = { ...fieldStories.Labelled, play: fieldStories.Labelled.play };

export const WithError: Story = { ...fieldStories.WithError, play: fieldStories.WithError.play };

export const WithSuccess: Story = {
  ...fieldStories.WithSuccess,
  play: fieldStories.WithSuccess.play,
};

export const Required: Story = { ...fieldStories.Required, play: fieldStories.Required.play };

export const NotRequired: Story = {
  ...fieldStories.NotRequired,
  play: fieldStories.NotRequired.play,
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
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvas }) => {
    await expect(controlsIn(canvas)).toBe(0);
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
    await expect(control(canvas, "up")).toBeVisible();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
    await expect(control(canvas, "up")).toBeVisible();
  },
};

export const Sections: Story = { ...input.Sections, play: input.Sections.play };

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
    await expect(canvas.getByTestId("container")).toContainElement(field(canvas));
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
