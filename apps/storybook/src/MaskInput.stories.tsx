import { MaskInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Phone";

const meta = {
  component: MaskInput,
  argTypes: argTypesOf(MaskInput),
  args: { "aria-label": name, mask: "(999) 999-9999" },
} satisfies ComponentMeta<typeof MaskInput>;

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

const fieldStories = fieldStoriesOf(null, { label: "New phone", error: "Too short" });

const field = (canvas: Canvas) => canvas.getByLabelText(name);

const shows = (args: Story["args"], text: string) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(field(canvas)).toHaveValue(text);
  },
});

const typing = (args: Story["args"], typed: string, shown: string, left = shown) => ({
  args,
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await userEvent.click(field(canvas));
    if (typed !== "") await userEvent.keyboard(typed);
    await waitFor(() => expect(field(canvas)).toHaveValue(shown));
    await userEvent.tab();
    await waitFor(() => expect(field(canvas)).toHaveValue(left));
  },
});

export const Typed: Story = {
  args: { onChange: fn(), onChangeRaw: fn(), onComplete: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(field(canvas));
    await userEvent.keyboard("1234567890");
    await waitFor(() => expect(field(canvas)).toHaveValue("(123) 456-7890"));
    await expect(args.onChange).toHaveBeenLastCalledWith("1234567890");
    await expect(args.onChangeRaw).toHaveBeenLastCalledWith("1234567890", "(123) 456-7890");
    await expect(args.onComplete).toHaveBeenCalledExactlyOnceWith("(123) 456-7890", "1234567890");
  },
};

export const StartsWithAValue: Story = {
  ...shows({ defaultValue: "1234567890" }, "(123) 456-7890"),
  play: shows({ defaultValue: "1234567890" }, "(123) 456-7890").play,
};

export const HeldByTheApp: Story = {
  ...typing({ value: "123" }, "4", "(123) ___-____", "(123) "),
  play: typing({ value: "123" }, "4", "(123) ___-____", "(123) ").play,
};

export const AListAsTheMask: Story = {
  ...typing({ mask: ["+", /[1-9]/, " ", /[0-9]/, /[0-9]/] }, "312", "+3 12"),
  play: typing({ mask: ["+", /[1-9]/, " ", /[0-9]/, /[0-9]/] }, "312", "+3 12").play,
};

export const OwnTokens: Story = {
  ...typing({ mask: "hh:hh", tokens: { h: /[0-9a-f]/ } }, "a4zf0", "a4:f0"),
  play: typing({ mask: "hh:hh", tokens: { h: /[0-9a-f]/ } }, "a4zf0", "a4:f0").play,
};

export const AMaskForTheValue: Story = {
  ...typing(
    {
      mask: "9999 9999",
      modify: (raw) => (raw.startsWith("3") ? { mask: "9999 999999" } : undefined),
    },
    "3782822463",
    "3782 822463",
  ),
  play: typing(
    {
      mask: "9999 9999",
      modify: (raw) => (raw.startsWith("3") ? { mask: "9999 999999" } : undefined),
    },
    "3782822463",
    "3782 822463",
  ).play,
};

export const OwnSlots: Story = {
  ...typing({ mask: "99/99/9999", slotChar: "DD/MM/YYYY" }, "31", "31/MM/YYYY", "31/"),
  play: typing({ mask: "99/99/9999", slotChar: "DD/MM/YYYY" }, "31", "31/MM/YYYY", "31/").play,
};

export const NoSlots: Story = {
  ...typing({ slotChar: null }, "12", "(12"),
  play: typing({ slotChar: null }, "12", "(12").play,
};

export const SlotsAlwaysShown: Story = {
  ...shows({ alwaysShowMask: true }, "(___) ___-____"),
  play: shows({ alwaysShowMask: true }, "(___) ___-____").play,
};

export const SlotsShownOnFocus: Story = {
  ...typing({ alwaysShowMask: false, showMaskOnFocus: true }, "", "(___) ___-____", ""),
  play: typing({ alwaysShowMask: false, showMaskOnFocus: true }, "", "(___) ___-____", "").play,
};

export const SlotsNotShownOnFocus: Story = {
  ...typing({ showMaskOnFocus: false }, "", ""),
  play: typing({ showMaskOnFocus: false }, "", "").play,
};

export const Transformed: Story = {
  ...typing({ mask: "AAA-999", transform: (char) => char.toUpperCase() }, "abc123", "ABC-123"),
  play: typing({ mask: "AAA-999", transform: (char) => char.toUpperCase() }, "abc123", "ABC-123")
    .play,
};

export const ClearedWhenNotComplete: Story = {
  ...typing({ autoClear: true }, "123", "(123) ___-____", ""),
  play: typing({ autoClear: true }, "123", "(123) ___-____", "").play,
};

export const KeptWhenNotComplete: Story = {
  ...typing({ autoClear: false }, "123", "(123) ___-____", "(123) "),
  play: typing({ autoClear: false }, "123", "(123) ___-____", "(123) ").play,
};

const takesTheReset = fn<(reset: () => void) => void>();

export const ClearedFromOutside: Story = {
  args: { defaultValue: "123", resetRef: takesTheReset },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveValue("(123) ");
    takesTheReset.mock.lastCall?.[0]();
    await waitFor(() => expect(field(canvas)).toHaveValue(""));
  },
};

const typed = (type: "text" | "tel" | "password" | "search" | "url") => ({
  args: { type, defaultValue: "123" },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(field(canvas)).toHaveAttribute("type", type);
  },
});

export const TypeText: Story = { ...typed("text"), play: typed("text").play };

export const TypeTel: Story = { ...typed("tel"), play: typed("tel").play };

export const TypePassword: Story = { ...typed("password"), play: typed("password").play };

export const TypeSearch: Story = { ...typed("search"), play: typed("search").play };

export const TypeUrl: Story = { ...typed("url"), play: typed("url").play };

const sized = (size: "xs" | "sm" | "md" | "lg" | "xl") => ({
  args: { size },
  play: async ({ canvas }: { readonly canvas: Canvas }) => {
    await expect(field(canvas).closest("[data-size]")).toHaveAttribute("data-size", size);
  },
});

export const SizeXs: Story = { ...sized("xs"), play: sized("xs").play };

export const SizeSm: Story = { ...sized("sm"), play: sized("sm").play };

export const SizeMd: Story = { ...sized("md"), play: sized("md").play };

export const SizeLg: Story = { ...sized("lg"), play: sized("lg").play };

export const SizeXl: Story = { ...sized("xl"), play: sized("xl").play };

export const Pointer: Story = { ...input.Pointer, play: input.Pointer.play };

export const NotPointer: Story = { ...input.NotPointer, play: input.NotPointer.play };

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
  ...input.LoadingOnTheRight,
  play: input.LoadingOnTheRight.play,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
};

export const NotLoading: Story = { ...input.NotLoading, play: input.NotLoading.play };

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
