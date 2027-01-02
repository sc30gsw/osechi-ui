import { Cascader, type CascaderOption } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import {
  clearsBesideALoader,
  fieldStoriesOf,
  inputStories,
  pointerEventsOf,
} from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const places: readonly CascaderOption[] = [
  {
    value: "asia",
    label: "Asia",
    children: [
      {
        value: "japan",
        label: "Japan",
        children: [
          { value: "tokyo", label: "Tokyo" },
          { value: "kyoto", label: "Kyoto" },
        ],
      },
      { value: "korea", label: "Korea", children: [{ value: "seoul", label: "Seoul" }] },
    ],
  },
  {
    value: "europe",
    label: "Europe",
    children: [
      { value: "paris", label: "Paris" },
      { value: "berlin", label: "Berlin", disabled: true },
    ],
  },
  { value: "moon", label: "The moon" },
];

const tokyo = ["asia", "japan", "tokyo"];
const pathOfTokyo = "Asia / Japan / Tokyo";

const meta = {
  component: Cascader,
  argTypes: argTypesOf(Cascader),
  args: { "aria-label": "Place", data: places },
} satisfies ComponentMeta<typeof Cascader>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const input = inputStories({
  error: "Pick a place",
  success: "Looks good",
  role: "combobox",
  name: "Place",
});

const fieldStories = fieldStoriesOf("combobox");

const field = () => screen.getByRole("combobox");
const textsIn = (list: HTMLElement) =>
  [...list.querySelectorAll('[role="option"]')].map((option) => option.textContent);
const columns = () => screen.queryAllByRole("listbox").map(textsIn);
const option = (name: string) => screen.findByRole("option", { name });
const press = async (name: string) => userEvent.click(await option(name));
const isShown = async () => drawnIn((await screen.findAllByRole("listbox"))[0] as HTMLElement);
const isShut = () =>
  waitFor(async () => {
    await expect(field()).toHaveAttribute("aria-expanded", "false");
    await expect(screen.queryByRole("listbox")).toBeNull();
  });
const current = () => document.querySelector("[data-combobox-selected]")?.textContent;
const holds = (value: string) => waitFor(() => expect(field()).toHaveValue(value));

export const Chosen: Story = {
  args: { onChange: fn(), onDropdownOpen: fn(), onDropdownClose: fn(), closeOnSelect: true },
  play: async ({ args }) => {
    await userEvent.click(field());
    await press("Asia");
    await press("Japan");
    await expect(args.onChange).not.toHaveBeenCalled();
    await press("Kyoto");
    await holds("Asia / Japan / Kyoto");
    await expect(args.onChange).toHaveBeenCalledWith(
      ["asia", "japan", "kyoto"],
      [places[0], places[0]?.children?.[0], places[0]?.children?.[0]?.children?.[1]],
    );
    await expect(args.onDropdownOpen).toHaveBeenCalledWith("mouse");
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
    await isShut();
  },
};

export const StaysOpenOnceChosen: Story = {
  args: { closeOnSelect: false, allowDeselect: false },
  play: async () => {
    await userEvent.click(field());
    await press("The moon");
    await holds("The moon");
    await expect(field()).toHaveAttribute("aria-expanded", "true");
  },
};

export const WithTheKeys: Story = {
  args: { closeOnSelect: true },
  play: async () => {
    field().focus();
    await userEvent.keyboard("{ArrowDown}");
    await isShown();
    await waitFor(() => expect(current()).toBe("Asia"));
    await userEvent.keyboard("{ArrowRight}");
    await waitFor(() => expect(current()).toBe("Japan"));
    await userEvent.keyboard("{ArrowRight}{ArrowDown}{Enter}");
    await holds("Asia / Japan / Kyoto");
    await isShut();
  },
};

export const HeldByTheApp: Story = {
  args: { value: ["moon"] },
  play: async () => {
    await userEvent.click(field());
    await press("Europe");
    await press("Paris");
    await holds("The moon");
  },
};

export const ChosenFirst: Story = {
  args: { defaultValue: tokyo, defaultDropdownOpened: true },
  play: async () => {
    await expect(field()).toHaveValue(pathOfTokyo);
    await isShown();
    await expect(columns()).toEqual([
      ["Asia", "Europe", "The moon"],
      ["Japan", "Korea"],
      ["Tokyo", "Kyoto"],
    ]);
    await expect(await option("Tokyo")).toHaveAttribute("aria-selected", "true");
  },
};

export const Deselects: Story = {
  args: { defaultValue: ["moon"], allowDeselect: true },
  play: async () => {
    await userEvent.click(field());
    await press("The moon");
    await holds("");
  },
};

export const KeepsTheChosenOne: Story = {
  args: { defaultValue: ["moon"], allowDeselect: false },
  play: async () => {
    await userEvent.click(field());
    await press("The moon");
    await isShut();
    await expect(field()).toHaveValue("The moon");
  },
};

export const AnyLevel: Story = {
  args: { changeOnSelect: true },
  play: async () => {
    await userEvent.click(field());
    await press("Asia");
    await holds("Asia");
    await press("Japan");
    await holds("Asia / Japan");
  },
};

export const OnlyTheLastLevel: Story = {
  args: { changeOnSelect: false },
  play: async () => {
    await userEvent.click(field());
    await press("Asia");
    await option("Japan");
    await expect(field()).toHaveValue("");
  },
};

const drawnOption = async (name: string) => {
  await isShown();
  return option(name);
};
const pointAt = async (name: string) => {
  const target = await drawnOption(name);
  const { left, top } = target.getBoundingClientRect();
  await userEvent.pointer({ target, coords: { clientX: left + 20, clientY: top + 5 } });
};

export const OpensOnHover: Story = {
  args: { expandTrigger: "hover", safeAreaPolygon: { buffer: 2 } },
  play: async () => {
    await userEvent.click(field());
    await pointAt("Asia");
    await option("Japan");
  },
};

export const OpensOnAPress: Story = {
  args: { expandTrigger: "click" },
  play: async () => {
    await userEvent.click(field());
    await pointAt("Asia");
    await new Promise(requestAnimationFrame);
    await expect(columns()).toHaveLength(1);
    await press("Asia");
    await option("Japan");
  },
};

const towards = async () => {
  await userEvent.click(field());
  await pointAt("Asia");
  await option("Japan");
  const next = screen.getAllByRole("listbox")[1]?.getBoundingClientRect() as DOMRect;
  const europe = await option("Europe");
  const at = { clientX: next.left - 30, clientY: europe.getBoundingClientRect().top };
  (await option("Asia")).dispatchEvent(new MouseEvent("mouseleave", at));
  const nearer = { clientX: at.clientX + 8, clientY: at.clientY + 2 };
  europe.dispatchEvent(new MouseEvent("mouseenter", nearer));
  europe.dispatchEvent(new MouseEvent("mousemove", { ...nearer, bubbles: true }));
  await Promise.resolve();
  return columns()[1];
};

export const WithASafeArea: Story = {
  args: { expandTrigger: "hover", safeAreaPolygon: true },
  play: async () => {
    await expect(await towards()).toEqual(["Japan", "Korea"]);
  },
};

export const WithoutASafeArea: Story = {
  args: { expandTrigger: "hover", safeAreaPolygon: false },
  play: async () => {
    await expect(await towards()).toEqual(["Paris", "Berlin"]);
  },
};

export const ListOfPaths: Story = {
  args: { withColumns: false, defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(columns()).toEqual([
      [
        pathOfTokyo,
        "Asia / Japan / Kyoto",
        "Asia / Korea / Seoul",
        "Europe / Paris",
        "Europe / Berlin",
        "The moon",
      ],
    ]);
  },
};

export const Columns: Story = {
  args: { withColumns: true, defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(columns()).toEqual([["Asia", "Europe", "The moon"]]);
  },
};

export const Searchable: Story = {
  args: { searchable: true, onSearchChange: fn(), nothingFoundMessage: "No place has this name" },
  play: async ({ args }) => {
    await userEvent.type(field(), "ky");
    await waitFor(() => expect(columns()).toEqual([[pathOfTokyo, "Asia / Japan / Kyoto"]]));
    await expect(args.onSearchChange).toHaveBeenCalledWith("ky");
    await userEvent.type(field(), "zz");
    await drawnIn(await screen.findByText("No place has this name"));
  },
};

export const NotSearchable: Story = {
  args: { searchable: false },
  play: async () => {
    await expect(field()).toHaveAttribute("readonly");
  },
};

export const TextHeldByTheApp: Story = {
  args: { searchable: true, searchValue: "seo", dropdownOpened: true },
  play: async () => {
    await expect(field()).toHaveValue("seo");
    await waitFor(() => expect(columns()).toEqual([["Asia / Korea / Seoul"]]));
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
  args: { searchable: true, defaultSearchValue: "par", defaultDropdownOpened: false },
  play: async () => {
    await expect(field()).toHaveValue("par");
    await expect(field()).toHaveAttribute("aria-expanded", "false");
  },
};

export const OwnFilterAndSearchOption: Story = {
  args: {
    searchable: true,
    filter: (query, options) => options.at(-1)?.value.startsWith(query) === true,
    renderSearchOption: (query, options) => `${options.at(-1)?.value} for ${query}`,
  },
  play: async () => {
    await userEvent.type(field(), "k");
    await waitFor(() => expect(columns()).toEqual([["kyoto for k"]]));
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

const open = { defaultValue: tokyo, defaultDropdownOpened: true } as const;

export const OwnTexts: Story = {
  args: {
    ...open,
    formatValue: ({ value }) => value.at(-1),
    renderOption: ({ value }, level) => `${level + 1}: ${value}`,
  },
  play: async () => {
    await expect(field()).toHaveValue("tokyo");
    await isShown();
    await expect(columns().at(-1)).toEqual(["3: tokyo", "3: kyoto"]);
  },
};

export const OwnSeparator: Story = {
  args: { ...open, separator: ">", withColumns: false },
  play: async () => {
    await expect(field()).toHaveValue("Asia > Japan > Tokyo");
    await isShown();
    await expect(columns()[0]).toContain("Asia > Japan > Kyoto");
  },
};

const column = () => document.querySelector<HTMLElement>(".osechi-Cascader-column");

export const FewNarrowColumns: Story = {
  args: {
    ...open,
    columnWidth: 140,
    maxDisplayedLevels: 2,
    previousLevelsControlLabel: "Earlier places",
    nextLevelsControlLabel: "Later places",
  },
  play: async () => {
    await isShown();
    await expect(column()).toHaveStyle({ width: "140px" });
    await expect(columns()).toEqual([
      ["Japan", "Korea"],
      ["Tokyo", "Kyoto"],
    ]);
    await userEvent.click(screen.getByRole("button", { name: "Earlier places" }));
    await option("Europe");
    await userEvent.click(screen.getByRole("button", { name: "Later places" }));
    await option("Kyoto");
  },
};

const many = Array.from({ length: 60 }, (_, index) => ({ value: `Room ${index + 1}` }));

export const ManyOptions: Story = {
  args: {
    data: many,
    defaultDropdownOpened: true,
    maxDropdownHeight: 150,
    scrollAreaProps: { type: "always" },
  },
  play: async () => {
    await isShown();
    const area = document.querySelector<HTMLElement>(".osechi-Cascader-columnScroll");
    await expect(area?.offsetHeight).toBe(150);
    await expect(area?.querySelector('[data-orientation="vertical"]')).not.toBeNull();
  },
};

const clearButton = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLElement>(".osechi-InputClearButton-root");
const chevron = (canvasElement: HTMLElement) =>
  canvasElement.querySelector(".osechi-ComboboxChevron-root");

const clearing = { clearable: true, defaultValue: ["moon"] } as const;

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
  args: { clearable: false, defaultValue: ["moon"] },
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

const tick = async () =>
  (await option("Tokyo")).querySelector(".osechi-Cascader-columnOptionCheck");

export const TickAtTheLeft: Story = {
  args: { ...open, withCheckIcon: true, checkIconPosition: "left" },
  play: async () => {
    await isShown();
    await expect((await tick())?.nextElementSibling).toHaveTextContent("Tokyo");
  },
};

export const TickAtTheRight: Story = {
  args: { ...open, checkIconPosition: "right" },
  play: async () => {
    await isShown();
    await expect((await tick())?.previousElementSibling).toHaveTextContent("Tokyo");
  },
};

export const NoTick: Story = {
  args: { ...open, withCheckIcon: false },
  play: async () => {
    await isShown();
    await expect(await tick()).toBeNull();
  },
};

export const OwnChevronColor: Story = {
  args: { chevronColor: "rgb(1, 2, 3)" },
  play: async ({ canvasElement }) => {
    await expect(chevron(canvasElement)).toHaveStyle({ stroke: "rgb(1, 2, 3)" });
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: ["moon"] },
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
    ...open,
    comboboxProps: { shadow: "xl" },
    hiddenInputProps: { title: "The hidden input" },
    name: "to",
  },
  play: async ({ canvas }) => {
    await isShown();
    await expect(canvas.getByTitle("The hidden input")).toHaveValue("asia,japan,tokyo");
    await expect(canvas.getByTitle("The hidden input")).toHaveAttribute("name", "to");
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
  args: { ...clearing, loading: true },
  play: clearsBesideALoader,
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
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(field());
  },
};

export const GivesItsRoot: Story = { ...input.GivesItsRoot, play: input.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...pointerEventsOf("left", "-moz-initial", "Place"),
  play: pointerEventsOf("left", "-moz-initial", "Place").play,
};
export const LeftSectionAll: Story = {
  ...pointerEventsOf("left", "all", "Place"),
  play: pointerEventsOf("left", "all", "Place").play,
};
export const LeftSectionAuto: Story = {
  ...pointerEventsOf("left", "auto", "Place"),
  play: pointerEventsOf("left", "auto", "Place").play,
};
export const LeftSectionFill: Story = {
  ...pointerEventsOf("left", "fill", "Place"),
  play: pointerEventsOf("left", "fill", "Place").play,
};
export const LeftSectionInherit: Story = {
  ...pointerEventsOf("left", "inherit", "Place"),
  play: pointerEventsOf("left", "inherit", "Place").play,
};
export const LeftSectionInitial: Story = {
  ...pointerEventsOf("left", "initial", "Place"),
  play: pointerEventsOf("left", "initial", "Place").play,
};
export const LeftSectionNone: Story = {
  ...pointerEventsOf("left", "none", "Place"),
  play: pointerEventsOf("left", "none", "Place").play,
};
export const LeftSectionPainted: Story = {
  ...pointerEventsOf("left", "painted", "Place"),
  play: pointerEventsOf("left", "painted", "Place").play,
};
export const LeftSectionRevert: Story = {
  ...pointerEventsOf("left", "revert", "Place"),
  play: pointerEventsOf("left", "revert", "Place").play,
};
export const LeftSectionRevertLayer: Story = {
  ...pointerEventsOf("left", "revert-layer", "Place"),
  play: pointerEventsOf("left", "revert-layer", "Place").play,
};
export const LeftSectionStroke: Story = {
  ...pointerEventsOf("left", "stroke", "Place"),
  play: pointerEventsOf("left", "stroke", "Place").play,
};
export const LeftSectionUnset: Story = {
  ...pointerEventsOf("left", "unset", "Place"),
  play: pointerEventsOf("left", "unset", "Place").play,
};
export const LeftSectionVisible: Story = {
  ...pointerEventsOf("left", "visible", "Place"),
  play: pointerEventsOf("left", "visible", "Place").play,
};
export const LeftSectionVisibleFill: Story = {
  ...pointerEventsOf("left", "visibleFill", "Place"),
  play: pointerEventsOf("left", "visibleFill", "Place").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...pointerEventsOf("left", "visiblePainted", "Place"),
  play: pointerEventsOf("left", "visiblePainted", "Place").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...pointerEventsOf("left", "visibleStroke", "Place"),
  play: pointerEventsOf("left", "visibleStroke", "Place").play,
};
export const RightSectionMozInitial: Story = {
  ...pointerEventsOf("right", "-moz-initial", "Place"),
  play: pointerEventsOf("right", "-moz-initial", "Place").play,
};
export const RightSectionAll: Story = {
  ...pointerEventsOf("right", "all", "Place"),
  play: pointerEventsOf("right", "all", "Place").play,
};
export const RightSectionAuto: Story = {
  ...pointerEventsOf("right", "auto", "Place"),
  play: pointerEventsOf("right", "auto", "Place").play,
};
export const RightSectionFill: Story = {
  ...pointerEventsOf("right", "fill", "Place"),
  play: pointerEventsOf("right", "fill", "Place").play,
};
export const RightSectionInherit: Story = {
  ...pointerEventsOf("right", "inherit", "Place"),
  play: pointerEventsOf("right", "inherit", "Place").play,
};
export const RightSectionInitial: Story = {
  ...pointerEventsOf("right", "initial", "Place"),
  play: pointerEventsOf("right", "initial", "Place").play,
};
export const RightSectionNone: Story = {
  ...pointerEventsOf("right", "none", "Place"),
  play: pointerEventsOf("right", "none", "Place").play,
};
export const RightSectionPainted: Story = {
  ...pointerEventsOf("right", "painted", "Place"),
  play: pointerEventsOf("right", "painted", "Place").play,
};
export const RightSectionRevert: Story = {
  ...pointerEventsOf("right", "revert", "Place"),
  play: pointerEventsOf("right", "revert", "Place").play,
};
export const RightSectionRevertLayer: Story = {
  ...pointerEventsOf("right", "revert-layer", "Place"),
  play: pointerEventsOf("right", "revert-layer", "Place").play,
};
export const RightSectionStroke: Story = {
  ...pointerEventsOf("right", "stroke", "Place"),
  play: pointerEventsOf("right", "stroke", "Place").play,
};
export const RightSectionUnset: Story = {
  ...pointerEventsOf("right", "unset", "Place"),
  play: pointerEventsOf("right", "unset", "Place").play,
};
export const RightSectionVisible: Story = {
  ...pointerEventsOf("right", "visible", "Place"),
  play: pointerEventsOf("right", "visible", "Place").play,
};
export const RightSectionVisibleFill: Story = {
  ...pointerEventsOf("right", "visibleFill", "Place"),
  play: pointerEventsOf("right", "visibleFill", "Place").play,
};
export const RightSectionVisiblePainted: Story = {
  ...pointerEventsOf("right", "visiblePainted", "Place"),
  play: pointerEventsOf("right", "visiblePainted", "Place").play,
};
export const RightSectionVisibleStroke: Story = {
  ...pointerEventsOf("right", "visibleStroke", "Place"),
  play: pointerEventsOf("right", "visibleStroke", "Place").play,
};
