import { PhoneInput } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, spyOn, userEvent, waitFor, type within } from "storybook/test";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Phone";

const meta = {
  component: PhoneInput,
  argTypes: argTypesOf(PhoneInput),
  args: { "aria-label": name },
} satisfies ComponentMeta<typeof PhoneInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = ReturnType<typeof within>;

type CanvasContext = { readonly canvas: Canvas };

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = { args: { defaultCountry: "us" } };

const input = inputStories({ error: "Too short", success: "Looks good", role: null, name });

const fieldStories = fieldStoriesOf(null, { label: "New phone", error: "Too short" });

const field = (canvas: Canvas) => canvas.getByLabelText(name);
const button = (canvas: Canvas) => canvas.getByRole("combobox");
const search = () => screen.findByPlaceholderText("Search countries");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const country = (named: string | RegExp) => screen.findByRole("option", { name: named });
const isShown = async () => drawnIn(await screen.findByRole("listbox"));
const isShut = (canvas: Canvas) =>
  waitFor(() => expect(button(canvas)).toHaveAttribute("aria-expanded", "false"));
const holds = (canvas: Canvas, text: string) =>
  waitFor(() => expect(field(canvas)).toHaveValue(text));

async function types(canvas: Canvas, typed: string) {
  await userEvent.click(field(canvas));
  await userEvent.keyboard(typed);
}

export const Typed: Story = {
  args: { onChange: fn(), onCountryChange: fn() },
  play: async ({ args, canvas }) => {
    await types(canvas, "+81312345678");
    await waitFor(() => expect(button(canvas)).toHaveAccessibleName("Japan"));
    await expect(args.onChange).toHaveBeenLastCalledWith(
      "+81312345678",
      expect.objectContaining({ country: expect.objectContaining({ iso2: "jp" }) }),
    );
    await expect(args.onCountryChange).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ iso2: "jp" }),
    );
  },
};

export const StartsWithAValue: Story = {
  args: { defaultValue: "+12025551234" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveValue("+1 (202) 555-1234");
    await expect(button(canvas)).toHaveTextContent("US");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "+12025551234" },
  play: async ({ canvas }) => {
    await types(canvas, "{Backspace}");
    await holds(canvas, "+1 (202) 555-1234");
  },
};

export const CountryChosen: Story = {
  args: {
    defaultValue: "+12025551234",
    onCountryChange: fn(),
    onDropdownOpen: fn(),
    onDropdownClose: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.click(button(canvas));
    await isShown();
    await expect(await country(/^United States/)).toHaveAttribute("aria-selected", "true");
    await userEvent.type(await search(), "japan");
    await waitFor(() => expect(options()).toEqual(["Japan+81"]));
    await userEvent.click(await country(/^Japan/));
    await isShut(canvas);
    await expect(button(canvas)).toHaveAccessibleName("Japan");
    await expect(field(canvas)).toHaveFocus();
    await expect(args.onCountryChange).toHaveBeenCalledOnce();
    await expect(args.onDropdownOpen).toHaveBeenCalledOnce();
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
  },
};

const international = {
  args: { valueFormat: "international", defaultCountry: "us", onChange: fn() },
} as const;

export const InternationalValue: Story = {
  ...international,
  play: async ({ args, canvas }) => {
    await types(canvas, "{End}2025551234");
    await holds(canvas, "+1 (202) 555-1234");
    await expect(args.onChange).toHaveBeenLastCalledWith("+12025551234", expect.anything());
  },
};

export const NationalValue: Story = {
  args: { valueFormat: "national", defaultCountry: "us", onChange: fn() },
  play: async ({ args, canvas }) => {
    await types(canvas, "{End}2025551234");
    await holds(canvas, "+1 (202) 555-1234");
    await expect(args.onChange).toHaveBeenLastCalledWith("2025551234", expect.anything());
  },
};

export const DialCodeShown: Story = {
  args: { international: true, defaultValue: "+12025551234" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveValue("+1 (202) 555-1234");
  },
};

export const DialCodeHidden: Story = {
  args: { international: false, defaultValue: "+12025551234" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveValue("(202) 555-1234");
  },
};

export const WithAnExtension: Story = {
  args: { withExtension: true, defaultCountry: "us", onChange: fn() },
  play: async ({ args, canvas }) => {
    await types(canvas, "{End}2025551234x12");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(
        "+12025551234x12",
        expect.objectContaining({ extension: "12" }),
      ),
    );
  },
};

export const WithoutAnExtension: Story = {
  args: { withExtension: false, defaultCountry: "us" },
  play: async ({ canvas }) => {
    await types(canvas, "{End}2025551234x12");
    await holds(canvas, "+1 (202) 555-1234");
  },
};

const detecting = (withCountryAutoDetect: boolean, shown: string) => ({
  args: { withCountryAutoDetect, defaultCountry: "us" },
  play: async ({ canvas }: CanvasContext) => {
    await types(canvas, "2045551234");
    await holds(canvas, "+1 (204) 555-1234");
    await expect(button(canvas)).toHaveAccessibleName(shown);
  },
});

export const CountryFromTheDigits: Story = {
  ...detecting(true, "Canada"),
  play: detecting(true, "Canada").play,
};

export const CountryKept: Story = {
  ...detecting(false, "United States"),
  play: detecting(false, "United States").play,
};

export const FilledByTheBrowser: Story = {
  args: { autocomplete: "tel" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("autocomplete", "tel");
  },
};

const prefixed = (behavior: "auto" | "strip" | "preserve", shown: string) => ({
  args: { nationalPrefixBehavior: behavior, defaultCountry: "gb", international: false },
  play: async ({ canvas }: CanvasContext) => {
    await types(canvas, "07911123456");
    await holds(canvas, shown);
  },
});

export const PrefixAuto: Story = {
  ...prefixed("auto", "7911 123456"),
  play: prefixed("auto", "7911 123456").play,
};

export const PrefixDropped: Story = {
  args: { nationalPrefixBehavior: "strip", defaultCountry: "ru" },
  play: async ({ canvas }) => {
    await types(canvas, "88");
    await holds(canvas, "+7 (8");
  },
};

export const PrefixPreserved: Story = {
  ...prefixed("preserve", "0791 112345"),
  play: prefixed("preserve", "0791 112345").play,
};

export const OwnResolver: Story = {
  args: { resolveCountry: () => "ca" },
  play: async ({ canvas }) => {
    await types(canvas, "+12025551234");
    await waitFor(() => expect(button(canvas)).toHaveAccessibleName("Canada"));
  },
};

export const PreferredCountries: Story = {
  args: { preferredCountries: ["jp"], onlyCountries: ["us", "jp", "gb"], dropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["Japan+81", "United States+1", "United Kingdom+44"]);
  },
};

export const WithoutSomeCountries: Story = {
  args: {
    onlyCountries: ["us", "jp", "gb"],
    excludeCountries: ["gb"],
    dropdownOpened: true,
    comboboxProps: { shadow: "xl", width: 320 },
  },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["United States+1", "Japan+81"]);
  },
};

export const HeldShut: Story = {
  args: { dropdownOpened: false },
  play: async ({ canvas }) => {
    await userEvent.click(button(canvas));
    await expect(button(canvas)).toHaveAttribute("aria-expanded", "false");
  },
};

export const Searchable: Story = {
  args: {
    searchable: true,
    searchPlaceholder: "Find a country",
    nothingFoundMessage: "No such country",
  },
  play: async ({ canvas }) => {
    await userEvent.click(button(canvas));
    await userEvent.type(await screen.findByPlaceholderText("Find a country"), "zz");
    await drawnIn(await screen.findByText("No such country"));
  },
};

export const NotSearchable: Story = {
  args: { searchable: false },
  play: async ({ canvas }) => {
    await userEvent.click(button(canvas));
    await isShown();
    await expect(screen.queryByPlaceholderText("Search countries")).toBeNull();
  },
};

export const Flags: Story = {
  args: {
    defaultCountry: "jp",
    onlyCountries: ["jp", "us"],
    renderFlag: (shown) => (
      <img
        src={`https://hatscripts.github.io/circle-flags/flags/${shown?.iso2 ?? "xx"}.svg`}
        alt=""
        width="20"
        height="20"
      />
    ),
  },
  play: async ({ canvas }) => {
    const flagIn = (part: HTMLElement) => part.querySelector("img")?.src.split("/").at(-1);
    await expect(flagIn(button(canvas))).toBe("jp.svg");
    await userEvent.click(button(canvas));
    await isShown();
    await expect(options()).toEqual(["Japan+81", "United States+1"]);
    await expect(screen.getAllByRole("option").map(flagIn)).toEqual(["jp.svg", "us.svg"]);
    await userEvent.click(await country(/United States/));
    await waitFor(() => expect(flagIn(button(canvas))).toBe("us.svg"));
  },
};

export const OwnOptionsAndNames: Story = {
  args: {
    onlyCountries: ["jp", "de"],
    dropdownOpened: true,
    selectCountryLabel: "Land",
    getCountryLabel: ({ iso2 }) => ({ jp: "Japan", de: "Deutschland" })[iso2] ?? iso2,
    renderCountryOption: ({ iso2, dialCode }) => `${iso2} ${dialCode}`,
  },
  play: async ({ canvas }) => {
    await isShown();
    await expect(options()).toEqual(["jp 81", "de 49"]);
    await expect(button(canvas)).toHaveAccessibleName("Land");
    await userEvent.type(await search(), "deutsch");
    await waitFor(() => expect(options()).toEqual(["de 49"]));
  },
};

export const WithChevron: Story = {
  args: { withChevron: true, defaultCountry: "us" },
  play: async ({ canvas }) => {
    await expect(button(canvas).querySelector("svg")).not.toBeNull();
  },
};

export const WithoutChevron: Story = {
  args: { withChevron: false, defaultCountry: "us" },
  play: async ({ canvas }) => {
    await expect(button(canvas).querySelector("svg")).toBeNull();
  },
};

async function goesToTheLast({
  args,
  canvas,
}: CanvasContext & { readonly args: { scrollBehavior?: ScrollBehavior } }) {
  await userEvent.click(button(canvas));
  await isShown();
  await userEvent.click(await search());
  const scrolled = spyOn(Element.prototype, "scrollIntoView");
  await userEvent.keyboard("{ArrowUp}");
  await waitFor(() =>
    expect(document.querySelector("[data-combobox-selected]")).toHaveTextContent(
      "Wallis and Futuna",
    ),
  );
  await expect(scrolled).toHaveBeenLastCalledWith({
    block: "nearest",
    behavior: args.scrollBehavior,
  });
  scrolled.mockRestore();
}

export const InstantScroll: Story = {
  args: { scrollBehavior: "instant", maxDropdownHeight: 150 },
  play: async (context) => {
    await goesToTheLast(context);
    await expect(
      screen.getByRole("listbox").closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight,
    ).toBe(150);
  },
};

export const SmoothScroll: Story = {
  args: { scrollBehavior: "smooth" },
  play: goesToTheLast,
};

export const AutoScroll: Story = {
  args: { scrollBehavior: "auto" },
  play: goesToTheLast,
};

export const ReadOnly: Story = {
  args: { readonly: true, defaultValue: "+12025551234" },
  play: async ({ canvas }) => {
    await expect(field(canvas)).toHaveAttribute("readonly");
    await expect(button(canvas)).toBeDisabled();
  },
};

export const LoadingOnTheRight: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="right"]')).not.toBeNull();
    await expect(button(canvas)).toBeInTheDocument();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="right"]')).toBeNull();
  },
};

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

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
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
