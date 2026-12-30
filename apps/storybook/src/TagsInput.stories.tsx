import { Button, createTagsInput, Stack, TagsInput, type TagsInputProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, spyOn, userEvent, waitFor } from "storybook/test";
import { fieldStoriesOf, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const [ume, matsu, take] = ["ume@example.com", "matsu@example.com", "take@example.com"] as const;
const addresses = [ume, matsu, take];

const meta = {
  component: TagsInput,
  argTypes: argTypesOf(TagsInput),
  args: { "aria-label": "Email", data: addresses, placeholder: "Add an address" },
} satisfies ComponentMeta<typeof TagsInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Add an address", success: "Looks good", role: "combobox" });

const box = inputStories({
  error: "Add an address",
  success: "Looks good",
  role: "group",
  name: "The box",
});

const onTheBox = <Args extends object>(args: Args) => ({
  ...args,
  attributes: { input: { role: "group", "aria-label": "The box" } },
});

const fieldStories = fieldStoriesOf("combobox");

const field = () => screen.getByRole("combobox");
const pills = () =>
  [...document.querySelectorAll(".osechi-TagsInput-pill")].map((pill) => pill.textContent);
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const option = (name: string) => screen.findByRole("option", { name });
const isShown = async () => drawnIn(await screen.findByRole("listbox"));
const selected = () => document.querySelector("[data-combobox-selected]")?.textContent;
const holds = (...values: string[]) => waitFor(() => expect(pills()).toEqual(values));

export const TypedTags: Story = {
  args: { data: undefined, onChange: fn(), onOptionSubmit: fn() },
  play: async ({ args }) => {
    await userEvent.type(field(), "red{Enter}blue,");
    await holds("red", "blue");
    await expect(field()).toHaveValue("");
    await expect(args.onChange).toHaveBeenLastCalledWith(["red", "blue"]);
    await expect(args.onOptionSubmit).toHaveBeenCalledWith("red");
    await userEvent.keyboard("{Backspace}");
    await holds("red");
  },
};

export const Suggested: Story = {
  args: { onDropdownOpen: fn(), onDropdownClose: fn() },
  play: async ({ args }) => {
    await userEvent.click(field());
    await userEvent.click(await option(take));
    await holds(take);
    await waitFor(() => expect(options()).toEqual([ume, matsu]));
    await expect(args.onDropdownOpen).toHaveBeenCalledOnce();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(field()).toHaveAttribute("aria-expanded", "false"));
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
  },
};

export const Groups: Story = {
  args: {
    data: [
      ume,
      { group: "Shared", items: ["team", { value: "old", label: "old", disabled: true }] },
    ],
    defaultDropdownOpened: true,
  },
  play: async () => {
    await isShown();
    await expect(screen.getByRole("group", { name: "Shared" })).toBeInTheDocument();
    await expect(await option("old")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(await option("team"));
    await holds("team");
  },
};

export const HeldByTheApp: Story = {
  args: { value: [matsu] },
  play: async () => {
    await userEvent.type(field(), "red{Enter}");
    await holds(matsu);
  },
};

export const RemovedByItsPill: Story = {
  args: { defaultValue: [ume, take], onRemove: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: `Remove ${ume}` }));
    await holds(take);
    await expect(args.onRemove).toHaveBeenCalledWith(ume);
  },
};

export const AtMostTwo: Story = {
  args: { defaultValue: [ume, take], maxTags: 2, onMaxTags: fn() },
  play: async ({ args }) => {
    await userEvent.type(field(), "red{Enter}");
    await holds(ume, take);
    await expect(field()).toHaveValue("red");
    await expect(args.onMaxTags).toHaveBeenCalledWith("red");
  },
};

export const EachTagOnce: Story = {
  args: { defaultValue: ["Red"], allowDuplicates: false, onDuplicate: fn() },
  play: async ({ args }) => {
    await userEvent.type(field(), "red{Enter}");
    await holds("Red");
    await expect(args.onDuplicate).toHaveBeenCalledWith("red");
  },
};

export const TheSameTagTwice: Story = {
  args: { defaultValue: ["Red"], allowDuplicates: true },
  play: async () => {
    await userEvent.type(field(), "red{Enter}");
    await holds("Red", "red");
  },
};

export const OwnTestForADuplicate: Story = {
  args: { defaultValue: ["Red"], isDuplicate: (tag, tags) => tags.includes(tag) },
  play: async () => {
    await userEvent.type(field(), "red{Enter}Red{Enter}");
    await holds("Red", "red");
  },
};

export const OwnSplitTexts: Story = {
  args: { data: undefined, splitChars: [" ", ";"] },
  play: async () => {
    await userEvent.type(field(), "red blue;a,b{Enter}");
    await holds("red", "blue", "a,b");
  },
};

export const AddsTheTextOnLeaving: Story = {
  args: { acceptValueOnBlur: true },
  play: async () => {
    await userEvent.type(field(), "red");
    await userEvent.tab();
    await holds("red");
  },
};

export const KeepsTheTextOnLeaving: Story = {
  args: { acceptValueOnBlur: false },
  play: async () => {
    await userEvent.type(field(), "red");
    await userEvent.tab();
    await holds();
    await expect(field()).toHaveValue("red");
  },
};

export const OnePillForTheRest: Story = {
  args: { defaultValue: addresses, maxDisplayedValues: 1 },
  play: async () => {
    await expect(pills()).toEqual([ume, "+2 more"]);
  },
};

export const OwnPillForTheRest: Story = {
  args: {
    defaultValue: addresses,
    maxDisplayedValues: 1,
    maxDisplayedValuesContent: (hidden) => `and ${hidden} others`,
  },
  play: async () => {
    await expect(pills()).toEqual([ume, "and 2 others"]);
  },
};

const linesOfPills = () =>
  new Set(
    [...document.querySelectorAll<HTMLElement>(".osechi-TagsInput-pill")].map(
      (pill) => pill.offsetTop,
    ),
  ).size;

export const PillsOnSeveralLines: Story = {
  args: { defaultValue: addresses, wrapPills: true, w: 240 },
  play: async () => {
    await expect(linesOfPills()).toBeGreaterThan(1);
  },
};

export const PillsOnOneLine: Story = {
  args: { defaultValue: addresses, wrapPills: false, w: 240 },
  play: async () => {
    await expect(linesOfPills()).toBe(1);
  },
};

export const MovesThePills: Story = {
  args: { defaultValue: addresses, withPillsReorder: true },
  play: async () => {
    field().focus();
    await userEvent.keyboard("{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
    await holds(ume, take, matsu);
  },
};

export const KeepsThePillsInPlace: Story = {
  args: { defaultValue: addresses, withPillsReorder: false },
  play: async () => {
    field().focus();
    await userEvent.keyboard("{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
    await holds(...addresses);
    await expect(field()).toHaveFocus();
  },
};

export const OwnPills: Story = {
  args: {
    defaultValue: [ume, take],
    renderPill: ({ option: { label }, onRemove, disabled }) => (
      <Button size="compact-xs" variant="light" disabled={disabled} onClick={onRemove}>
        {label.split("@")[0]}
      </Button>
    ),
  },
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "ume" }));
    await waitFor(() => expect(canvas.queryByRole("button", { name: "ume" })).toBeNull());
    await expect(canvas.getByRole("button", { name: "take" })).toBeInTheDocument();
  },
};

export const TextHeldByTheApp: Story = {
  args: { searchValue: "ma", dropdownOpened: true },
  play: async () => {
    await expect(field()).toHaveValue("ma");
    await waitFor(() => expect(options()).toEqual([matsu]));
  },
};

export const HeldShut: Story = {
  args: { dropdownOpened: false },
  play: async () => {
    await userEvent.click(field());
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const TextToStartWith: Story = {
  args: { defaultSearchValue: "um", defaultDropdownOpened: false, onSearchChange: fn() },
  play: async ({ args }) => {
    await expect(field()).toHaveValue("um");
    await expect(field()).toHaveAttribute("aria-expanded", "false");
    await userEvent.type(field(), "e");
    await expect(args.onSearchChange).toHaveBeenLastCalledWith("ume");
  },
};

export const OwnFilterAndLimit: Story = {
  args: {
    limit: 2,
    filter: ({ options: all, search, limit }) =>
      all
        .filter((item) => "value" in item && String(item.value).startsWith(search))
        .slice(0, limit),
  },
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(options()).toEqual([ume, matsu]));
    await userEvent.type(field(), "t");
    await waitFor(() => expect(options()).toEqual([take]));
  },
};

export const OpensOnFocus: Story = {
  args: { openOnFocus: true },
  play: async () => {
    field().focus();
    await isShown();
  },
};

export const StaysShutOnFocus: Story = {
  args: { openOnFocus: false },
  play: async () => {
    field().focus();
    await new Promise(requestAnimationFrame);
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const SelectsTheFirstOption: Story = {
  args: {
    selectFirstOptionOnChange: true,
    selectFirstOptionOnDropdownOpen: true,
  },
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(selected()).toBe(ume));
    await userEvent.type(field(), "ta");
    await waitFor(() => expect(selected()).toBe(take));
  },
};

export const SelectsNoOptionItself: Story = {
  args: {
    selectFirstOptionOnChange: false,
    selectFirstOptionOnDropdownOpen: false,
  },
  play: async () => {
    await userEvent.click(field());
    await isShown();
    await new Promise(requestAnimationFrame);
    await expect(selected()).toBeUndefined();
    await userEvent.type(field(), "ta");
    await waitFor(() => expect(options()).toEqual([take]));
    await expect(selected()).toBeUndefined();
  },
};

const clearButton = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(".osechi-InputClearButton-root");

const clearing = { clearable: true, defaultValue: [ume], rightSection: "R" } as const;

export const Clearable: Story = {
  args: {
    ...clearing,
    clearSectionMode: "both",
    clearButtonProps: { title: "Clear" },
    onClear: fn(),
  },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await userEvent.click(canvas.getByTitle("Clear"));
    await holds();
    await expect(args.onClear).toHaveBeenCalledOnce();
    await waitFor(() => expect(clearButton(canvasElement)).toBeNull());
  },
};

export const NotClearable: Story = {
  args: { clearable: false, defaultValue: [ume] },
  play: async ({ canvasElement }) => {
    await expect(clearButton(canvasElement)).toBeNull();
  },
};

export const OnlyTheClearButton: Story = {
  args: { ...clearing, clearSectionMode: "clear" },
  play: async ({ canvas, canvasElement }) => {
    await expect(clearButton(canvasElement)).not.toBeNull();
    await expect(canvas.queryByText("R")).toBeNull();
  },
};

export const OnlyTheRightSection: Story = {
  args: { ...clearing, clearSectionMode: "rightSection" },
  play: async ({ canvas, canvasElement }) => {
    await expect(clearButton(canvasElement)).toBeNull();
    await expect(canvas.getByText("R")).toBeInTheDocument();
  },
};

export const OwnOptions: Story = {
  args: {
    defaultDropdownOpened: true,
    renderOption: ({ option: { label } }) => <span>{label.split("@")[0]}</span>,
  },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["ume", "matsu", "take"]);
  },
};

const many = Array.from({ length: 60 }, (_, index) => `Room ${index + 1}`);
const heightOfTheOptions = () =>
  screen.getByRole("listbox").closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;

async function goesToTheLast({ args }: { args: { scrollBehavior?: ScrollBehavior } }) {
  await isShown();
  field().focus();
  const scrolled = spyOn(Element.prototype, "scrollIntoView");
  await userEvent.keyboard("{ArrowUp}");
  await waitFor(() => expect(selected()).toBe("Room 60"));
  await expect(scrolled).toHaveBeenLastCalledWith({
    block: "nearest",
    behavior: args.scrollBehavior,
  });
  scrolled.mockRestore();
}

export const ManyOptions: Story = {
  args: {
    data: many,
    defaultDropdownOpened: true,
    withScrollArea: true,
    maxDropdownHeight: 150,
    scrollAreaProps: { type: "always" },
    scrollBehavior: "instant",
  },
  play: async (context) => {
    await goesToTheLast(context);
    await expect(heightOfTheOptions()).toBe(150);
  },
};

export const SmoothScroll: Story = {
  args: { data: many, defaultDropdownOpened: true, scrollBehavior: "smooth" },
  play: goesToTheLast,
};

export const AutoScroll: Story = {
  args: { data: many, defaultDropdownOpened: true, scrollBehavior: "auto" },
  play: goesToTheLast,
};

export const AsHighAsTheViewport: Story = {
  args: { data: many, defaultDropdownOpened: true, floatingHeight: "viewport" },
  play: async () => {
    await isShown();
    await waitFor(() => expect(heightOfTheOptions()).toBeGreaterThan(220));
  },
};

export const WithoutAScrollArea: Story = {
  args: { defaultDropdownOpened: true, withScrollArea: false },
  play: async () => {
    await isShown();
    await expect(heightOfTheOptions()).toBeUndefined();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: [ume] },
  play: async () => {
    await userEvent.click(field());
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false },
  play: async () => {
    await userEvent.click(field());
    await isShown();
  },
};

export const PropsOfTheComboboxAndTheHiddenInput: Story = {
  args: {
    defaultDropdownOpened: true,
    defaultValue: [ume, take],
    comboboxProps: { shadow: "xl", width: 320 },
    hiddenInputProps: { title: "The hidden input" },
    hiddenInputValuesDivider: ";",
    name: "to",
  },
  play: async ({ canvas }) => {
    await isShown();
    await expect(canvas.getByTitle("The hidden input")).toHaveValue(`${ume};${take}`);
    await expect(canvas.getByTitle("The hidden input")).toHaveAttribute("name", "to");
  },
};

function WithAStore(props: TagsInputProps) {
  const people = createTagsInput({
    defaultValue: [ume],
    isValidTag: (tag) => tag.includes("@"),
  });
  return (
    <Stack>
      <TagsInput {...props} store={people} />
      <Button onClick={() => people.addSplittedTags(`${take}, nobody`)}>Add two texts</Button>
      <Button onClick={() => people.openDropdown()}>Open the list</Button>
    </Stack>
  );
}

export const FromOutside: Story = {
  render: (args) => <WithAStore {...args} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Add two texts" }));
    await holds(ume, take);
    await expect(field()).toHaveValue("nobody");
    await userEvent.clear(field());
    await userEvent.click(canvas.getByRole("button", { name: "Open the list" }));
    await isShown();
  },
};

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

export const DefaultVariant: Story = {
  args: onTheBox(box.DefaultVariant.args),
  play: box.DefaultVariant.play,
};

export const FilledVariant: Story = {
  args: onTheBox(box.FilledVariant.args),
  play: box.FilledVariant.play,
};

export const UnstyledVariant: Story = {
  args: onTheBox(box.UnstyledVariant.args),
  play: box.UnstyledVariant.play,
};

export const Loading: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".osechi-Loader-root")).not.toBeNull();
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".osechi-Loader-root")).toBeNull();
  },
};

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    bottomSectionProps: { title: "The bottom section" },
    size: "lg",
    radius: "xs",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByTitle("The bottom section")).toHaveTextContent("B");
  },
};

export const PropsOfTheSectionsAndTheRoot: Story = {
  args: onTheBox(box.PropsOfTheSectionsAndTheRoot.args),
  play: box.PropsOfTheSectionsAndTheRoot.play,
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

export const WithErrorStyles: Story = {
  args: onTheBox(box.WithErrorStyles.args),
  play: box.WithErrorStyles.play,
};

export const WithoutErrorStyles: Story = {
  args: onTheBox(box.WithoutErrorStyles.args),
  play: box.WithoutErrorStyles.play,
};

export const WithSuccessStyles: Story = {
  args: onTheBox(box.WithSuccessStyles.args),
  play: box.WithSuccessStyles.play,
};

export const WithoutSuccessStyles: Story = {
  args: onTheBox(box.WithoutSuccessStyles.args),
  play: box.WithoutSuccessStyles.play,
};

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
};

export const InAContainer: Story = {
  args: { inputContainer: (field) => <div data-testid="container">{field}</div> },
  play: inAContainer,
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial"),
  play: pointerEventsOf("left", "-moz-initial").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all"),
  play: pointerEventsOf("left", "all").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto"),
  play: pointerEventsOf("left", "auto").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill"),
  play: pointerEventsOf("left", "fill").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit"),
  play: pointerEventsOf("left", "inherit").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial"),
  play: pointerEventsOf("left", "initial").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none"),
  play: pointerEventsOf("left", "none").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted"),
  play: pointerEventsOf("left", "painted").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert"),
  play: pointerEventsOf("left", "revert").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer"),
  play: pointerEventsOf("left", "revert-layer").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke"),
  play: pointerEventsOf("left", "stroke").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset"),
  play: pointerEventsOf("left", "unset").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible"),
  play: pointerEventsOf("left", "visible").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill"),
  play: pointerEventsOf("left", "visibleFill").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted"),
  play: pointerEventsOf("left", "visiblePainted").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke"),
  play: pointerEventsOf("left", "visibleStroke").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial"),
  play: pointerEventsOf("right", "-moz-initial").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all"),
  play: pointerEventsOf("right", "all").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto"),
  play: pointerEventsOf("right", "auto").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill"),
  play: pointerEventsOf("right", "fill").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit"),
  play: pointerEventsOf("right", "inherit").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial"),
  play: pointerEventsOf("right", "initial").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none"),
  play: pointerEventsOf("right", "none").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted"),
  play: pointerEventsOf("right", "painted").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert"),
  play: pointerEventsOf("right", "revert").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer"),
  play: pointerEventsOf("right", "revert-layer").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke"),
  play: pointerEventsOf("right", "stroke").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset"),
  play: pointerEventsOf("right", "unset").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible"),
  play: pointerEventsOf("right", "visible").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill"),
  play: pointerEventsOf("right", "visibleFill").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted"),
  play: pointerEventsOf("right", "visiblePainted").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke"),
  play: pointerEventsOf("right", "visibleStroke").play,
};
