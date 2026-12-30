import { Button, type ComboboxOptionValue, createSelect, Select, Stack } from "@osechi/core";
import type { ComponentProps } from "@solidjs/web";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, spyOn, userEvent, waitFor } from "storybook/test";
import { fieldStoriesOf, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const addresses = ["ume@example.com", "matsu@example.com", "take@example.com"];

const meta = {
  component: Select,
  argTypes: argTypesOf(Select),
  args: { "aria-label": "Email", data: addresses },
} satisfies ComponentMeta<typeof Select>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({ error: "Pick an address", success: "Looks good", role: "combobox" });

const fieldStories = fieldStoriesOf("combobox");

const field = () => screen.getByRole("combobox");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const option = (name: string) => screen.findByRole("option", { name });
const isShown = async () => drawnIn(await screen.findByRole("listbox"));
const isShut = () =>
  waitFor(async () => {
    await expect(field()).toHaveAttribute("aria-expanded", "false");
    await expect(screen.queryByRole("listbox")).toBeNull();
  });
const selected = () => document.querySelector("[data-combobox-selected]")?.textContent;
const holds = (value: string) => waitFor(() => expect(field()).toHaveValue(value));

export const Chosen: Story = {
  args: { onChange: fn(), onOptionSubmit: fn(), onDropdownOpen: fn(), onDropdownClose: fn() },
  play: async ({ args }) => {
    await userEvent.click(field());
    await userEvent.click(await option("take@example.com"));
    await holds("take@example.com");
    await expect(args.onChange).toHaveBeenCalledWith("take@example.com", {
      value: "take@example.com",
      label: "take@example.com",
    });
    await expect(args.onOptionSubmit).toHaveBeenCalledWith("take@example.com");
    await expect(args.onDropdownOpen).toHaveBeenCalledWith("mouse");
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
    await isShut();
  },
};

export const WithTheKeys: Story = {
  play: async () => {
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await isShown();
    await waitFor(() => expect(selected()).toBe("ume@example.com"));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await holds("matsu@example.com");
    await isShut();
  },
};

export const Groups: Story = {
  args: {
    data: [
      "ume@example.com",
      {
        group: "Shared",
        items: [
          { value: "team", label: "The team" },
          { value: "old", label: "The old team", disabled: true },
        ],
      },
    ],
    defaultDropdownOpened: true,
  },
  play: async () => {
    await isShown();
    await expect(screen.getByRole("group", { name: "Shared" })).toBeInTheDocument();
    await expect(await option("The old team")).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(await option("The team"));
    await holds("The team");
  },
};

export const HeldByTheApp: Story = {
  args: { value: "matsu@example.com" },
  play: async () => {
    await userEvent.click(field());
    await userEvent.click(await option("take@example.com"));
    await isShut();
    await holds("matsu@example.com");
  },
};

export const ChosenFirst: Story = {
  args: { defaultValue: "take@example.com", defaultDropdownOpened: true },
  play: async () => {
    await expect(field()).toHaveValue("take@example.com");
    await expect(await option("take@example.com")).toHaveAttribute("aria-selected", "true");
  },
};

export const Deselects: Story = {
  args: { defaultValue: "ume@example.com", allowDeselect: true },
  play: async () => {
    await userEvent.click(field());
    await userEvent.click(await option("ume@example.com"));
    await holds("");
  },
};

export const KeepsTheChosenOne: Story = {
  args: { defaultValue: "ume@example.com", allowDeselect: false },
  play: async () => {
    await userEvent.click(field());
    await userEvent.click(await option("ume@example.com"));
    await isShut();
    await expect(field()).toHaveValue("ume@example.com");
  },
};

export const Searchable: Story = {
  args: { searchable: true, onSearchChange: fn(), nothingFoundMessage: "Nobody has this address" },
  play: async ({ args }) => {
    await userEvent.type(field(), "ta");
    await waitFor(() => expect(options()).toEqual(["take@example.com"]));
    await expect(args.onSearchChange).toHaveBeenCalledWith("ta");
    await userEvent.type(field(), "zz");
    await drawnIn(await screen.findByText("Nobody has this address"));
  },
};

export const NotSearchable: Story = {
  args: { searchable: false },
  play: async () => {
    await expect(field()).toHaveAttribute("readonly");
    await userEvent.type(field(), "ta");
    await expect(field()).toHaveValue("");
  },
};

export const TextHeldByTheApp: Story = {
  args: { searchable: true, searchValue: "ma", dropdownOpened: true },
  play: async () => {
    await expect(field()).toHaveValue("ma");
    await waitFor(() => expect(options()).toEqual(["matsu@example.com"]));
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
  args: { searchable: true, defaultSearchValue: "um", defaultDropdownOpened: false },
  play: async () => {
    await expect(field()).toHaveValue("um");
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const OwnFilterAndLimit: Story = {
  args: {
    searchable: true,
    limit: 2,
    filter: ({ options: all, search, limit }) =>
      all
        .filter((item) => "value" in item && String(item.value).startsWith(search))
        .slice(0, limit),
  },
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(options()).toEqual(["ume@example.com", "matsu@example.com"]));
    await userEvent.type(field(), "t");
    await waitFor(() => expect(options()).toEqual(["take@example.com"]));
  },
};

export const OpensOnFocus: Story = {
  args: { searchable: true, openOnFocus: true },
  play: async () => {
    field().focus();
    await isShown();
  },
};

export const StaysShutOnFocus: Story = {
  args: { searchable: true, openOnFocus: false },
  play: async () => {
    field().focus();
    await new Promise(requestAnimationFrame);
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const SelectsTheFirstOption: Story = {
  args: {
    searchable: true,
    selectFirstOptionOnChange: true,
    selectFirstOptionOnDropdownOpen: true,
  },
  play: async () => {
    await userEvent.click(field());
    await waitFor(() => expect(selected()).toBe("ume@example.com"));
    await userEvent.type(field(), "ta");
    await waitFor(() => expect(selected()).toBe("take@example.com"));
  },
};

export const SelectsNoOptionItself: Story = {
  args: {
    searchable: true,
    selectFirstOptionOnChange: false,
    selectFirstOptionOnDropdownOpen: false,
  },
  play: async () => {
    await userEvent.click(field());
    await isShown();
    await new Promise(requestAnimationFrame);
    await expect(selected()).toBeUndefined();
    await userEvent.type(field(), "ta");
    await waitFor(() => expect(options()).toEqual(["take@example.com"]));
    await expect(selected()).toBeUndefined();
  },
};

export const ChoosesOnBlur: Story = {
  args: { autoSelectOnBlur: true },
  play: async () => {
    await userEvent.click(field());
    await isShown();
    await userEvent.keyboard("{ArrowDown}");
    field().blur();
    await holds("ume@example.com");
  },
};

export const ChoosesNothingOnBlur: Story = {
  args: { autoSelectOnBlur: false },
  play: async () => {
    await userEvent.click(field());
    await isShown();
    await userEvent.keyboard("{ArrowDown}");
    field().blur();
    await isShut();
    await expect(field()).toHaveValue("");
  },
};

const clearButton = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(".osechi-InputClearButton-root");
const chevron = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".osechi-ComboboxChevron-root");

const clearing = { clearable: true, defaultValue: "ume@example.com" } as const;

export const Clearable: Story = {
  args: {
    ...clearing,
    clearSectionMode: "both",
    clearButtonProps: { title: "Clear" },
    onClear: fn(),
  },
  play: async ({ args, canvas, canvasElement }) => {
    await expect(chevron(canvasElement)).not.toBeNull();
    await userEvent.click(canvas.getByTitle("Clear"));
    await holds("");
    await expect(args.onClear).toHaveBeenCalledOnce();
    await waitFor(() => expect(clearButton(canvasElement)).toBeNull());
  },
};

export const NotClearable: Story = {
  args: { clearable: false, defaultValue: "ume@example.com" },
  play: async ({ canvasElement }) => {
    await expect(clearButton(canvasElement)).toBeNull();
  },
};

export const OnlyTheClearButton: Story = {
  args: { ...clearing, clearSectionMode: "clear" },
  play: async ({ canvasElement }) => {
    await expect(clearButton(canvasElement)).not.toBeNull();
    await expect(chevron(canvasElement)).toBeNull();
  },
};

export const OnlyTheRightSection: Story = {
  args: { ...clearing, clearSectionMode: "rightSection" },
  play: async ({ canvasElement }) => {
    await expect(clearButton(canvasElement)).toBeNull();
    await expect(chevron(canvasElement)).not.toBeNull();
  },
};

const ticked = { defaultValue: "matsu@example.com", defaultDropdownOpened: true } as const;
const tick = async () => (await option("matsu@example.com")).querySelector("svg");

export const TickAtTheLeft: Story = {
  args: { ...ticked, withCheckIcon: true, checkIconPosition: "left" },
  play: async () => {
    await isShown();
    await expect((await tick())?.nextElementSibling).toHaveTextContent("matsu@example.com");
  },
};

export const TickAtTheRight: Story = {
  args: { ...ticked, checkIconPosition: "right" },
  play: async () => {
    await isShown();
    await expect((await tick())?.previousElementSibling).toHaveTextContent("matsu@example.com");
  },
};

export const NoTick: Story = {
  args: { ...ticked, withCheckIcon: false },
  play: async () => {
    await isShown();
    await expect(await tick()).toBeNull();
  },
};

const labelStarts = () =>
  new Set(
    addresses.map((address) => Math.round(screen.getByText(address).getBoundingClientRect().left)),
  ).size;

export const AlignedLabels: Story = {
  args: { ...ticked, withAlignedLabels: true },
  play: async () => {
    await isShown();
    await expect(labelStarts()).toBe(1);
  },
};

export const LabelsAtTheStart: Story = {
  args: { ...ticked, withAlignedLabels: false },
  play: async () => {
    await isShown();
    await expect(labelStarts()).toBe(2);
  },
};

export const OwnOptions: Story = {
  args: {
    ...ticked,
    renderOption: ({ option: { label }, checked }) => (
      <span>
        {label.split("@")[0]}
        {checked ? ", chosen" : ""}
      </span>
    ),
  },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["ume", "matsu, chosen", "take"]);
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

export const OwnChevronColor: Story = {
  args: { chevronColor: "rgb(1, 2, 3)" },
  play: async ({ canvasElement }) => {
    await expect(chevron(canvasElement)).toHaveStyle({ stroke: "rgb(1, 2, 3)" });
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: "ume@example.com" },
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
    defaultValue: "ume@example.com",
    comboboxProps: { shadow: "xl", width: 320 },
    hiddenInputProps: { title: "The hidden input" },
    name: "to",
  },
  play: async ({ canvas }) => {
    await isShown();
    await expect(canvas.getByTitle("The hidden input")).toHaveValue("ume@example.com");
    await expect(canvas.getByTitle("The hidden input")).toHaveAttribute("name", "to");
  },
};

function WithAStore(props: ComponentProps<typeof Select>) {
  const address = createSelect<ComboboxOptionValue>({ defaultValue: "ume@example.com" });
  return (
    <Stack>
      <Select {...props} store={address} />
      <Button onClick={() => address.setValue("take@example.com")}>Choose take</Button>
      <Button onClick={() => address.openDropdown()}>Open the list</Button>
    </Stack>
  );
}

export const FromOutside: Story = {
  render: (args) => <WithAStore {...args} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Choose take" }));
    await holds("take@example.com");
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

export const DefaultVariant: Story = { ...input.DefaultVariant, play: input.DefaultVariant.play };

export const FilledVariant: Story = { ...input.FilledVariant, play: input.FilledVariant.play };

export const UnstyledVariant: Story = {
  ...input.UnstyledVariant,
  play: input.UnstyledVariant.play,
};

export const Loading: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(chevron(canvasElement)).toBeNull();
  },
};

export const LoadingBesideTheClearButton: Story = {
  args: { ...clearing, loading: true, onClear: fn() },
  play: async ({ args, canvasElement }) => {
    const loader = () => canvasElement.querySelector(".osechi-Loader-root");
    await expect(chevron(canvasElement)).toBeNull();
    await expect(loader()).toBeVisible();
    const button = clearButton(canvasElement);
    if (button === null) throw new Error("The loader took the place of the clear button.");
    await userEvent.click(button);
    await holds("");
    await expect(args.onClear).toHaveBeenCalledOnce();
    await expect(loader()).toBeVisible();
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
    await expect(chevron(canvasElement)).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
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
    inputSize: "30",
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
