import { Button, ComboboxPopover } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, spyOn, userEvent, waitFor } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const labels = ["Bug", "Feature", "Question"];

const meta = {
  component: ComboboxPopover,
  argTypes: argTypesOf(ComboboxPopover),
  args: { "aria-label": "Labels", data: labels },
  render: (args) => (
    <ComboboxPopover {...args}>
      <ComboboxPopover.Target>
        <Button variant="outline">Add a label</Button>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  ),
} satisfies ComponentMeta<typeof ComboboxPopover>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

const target = () => screen.getByRole("combobox", { name: "Labels" });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const option = (name: string) => screen.findByRole("option", { name });
const chosen = () =>
  screen.queryAllByRole("option", { selected: true }).map((each) => each.textContent);
const isShown = async () => drawnIn(await screen.findByRole("listbox"));
const isShut = () => waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());
const marked = () => document.querySelector("[data-combobox-selected]")?.textContent;
const search = () => screen.findByPlaceholderText<HTMLInputElement>("Search...");
const sent = (canvasElement: HTMLElement) =>
  canvasElement.querySelector<HTMLInputElement>('input[type="hidden"]');

export const Default: Story = {
  args: {
    defaultDropdownOpened: false,
    onChange: fn(),
    onOptionSubmit: fn(),
    onDropdownOpen: fn(),
    onDropdownClose: fn(),
  },
  play: async ({ args }) => {
    await expect(target()).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(target());
    await isShown();
    await expect(args.onDropdownOpen).toHaveBeenCalledWith("mouse");
    await userEvent.click(await option("Feature"));
    await isShut();
    await expect(args.onOptionSubmit).toHaveBeenCalledWith("Feature");
    await expect(args.onChange).toHaveBeenCalledWith("Feature");
    await expect(args.onDropdownClose).toHaveBeenCalledOnce();
    await waitFor(() => expect(target()).toHaveFocus());
  },
};

export const Multiple: Story = {
  args: { multiple: true, name: "labels", hiddenInputValuesDivider: "|" },
  play: async ({ canvasElement }) => {
    await userEvent.click(target());
    await userEvent.click(await option("Question"));
    await userEvent.click(await option("Bug"));
    await waitFor(() => expect(chosen()).toEqual(["Bug", "Question"]));
    await expect(sent(canvasElement)).toHaveValue("Question|Bug");
    await expect(sent(canvasElement)).toHaveAttribute("name", "labels");
    await isShown();
  },
};

export const One: Story = {
  args: { multiple: false },
  play: async () => {
    await userEvent.click(target());
    await userEvent.click(await option("Question"));
    await isShut();
  },
};

export const WithTheKeys: Story = {
  args: { defaultValue: "Bug" },
  play: async () => {
    target().focus();
    await userEvent.keyboard("{ArrowDown}");
    await isShown();
    await waitFor(() => expect(marked()).toBe("Bug"));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await isShut();
    await userEvent.click(target());
    await isShown();
    await expect(chosen()).toEqual(["Feature"]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: "Bug", dropdownOpened: true },
  play: async () => {
    await userEvent.click(await option("Feature"));
    await isShown();
    await expect(chosen()).toEqual(["Bug"]);
  },
};

export const HeldShut: Story = {
  args: { dropdownOpened: false },
  play: async () => {
    await userEvent.click(target());
    await expect(target()).toHaveAttribute("aria-expanded", "false");
  },
};

export const Searchable: Story = {
  args: {
    searchable: true,
    onSearchChange: fn(),
    nothingFoundMessage: "No label has this name",
  },
  play: async ({ args }) => {
    await userEvent.click(target());
    const field = await search();
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, "ea");
    await waitFor(() => expect(options()).toEqual(["Feature"]));
    await expect(args.onSearchChange).toHaveBeenCalledWith("ea");
    await userEvent.type(field, "zz");
    await drawnIn(await screen.findByText("No label has this name"));
  },
};

export const NotSearchable: Story = {
  args: { searchable: false, defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(screen.queryByPlaceholderText("Search...")).toBeNull();
  },
};

export const OwnSearchPlaceholder: Story = {
  args: { searchable: true, searchPlaceholder: "Find a label", defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(screen.getByPlaceholderText("Find a label")).toHaveAccessibleName("Find a label");
  },
};

export const TextHeldByTheApp: Story = {
  args: { searchable: true, searchValue: "ques", defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(await search()).toHaveValue("ques");
    await expect(options()).toEqual(["Question"]);
  },
};

export const TextToStartWith: Story = {
  args: { searchable: true, defaultSearchValue: "bu", defaultDropdownOpened: true },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["Bug"]);
    await userEvent.click(await option("Bug"));
    await isShut();
    await userEvent.click(target());
    await isShown();
    await expect(options()).toEqual(labels);
  },
};

export const OwnFilterAndLimit: Story = {
  args: {
    searchable: true,
    limit: 2,
    defaultDropdownOpened: true,
    filter: ({ options: all, search: text, limit }) =>
      all.filter((item) => "value" in item && String(item.value).startsWith(text)).slice(0, limit),
  },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["Bug", "Feature"]);
    await userEvent.type(await search(), "Q");
    await waitFor(() => expect(options()).toEqual(["Question"]));
  },
};

export const Groups: Story = {
  args: {
    data: [
      "Bug",
      {
        group: "Later",
        items: [
          { value: "idea", label: "An idea" },
          { value: "old", label: "An old idea", disabled: true },
        ],
      },
    ],
    defaultDropdownOpened: true,
  },
  play: async () => {
    await isShown();
    await expect(screen.getByRole("group", { name: "Later" })).toBeInTheDocument();
    await expect(await option("An old idea")).toHaveAttribute("aria-disabled", "true");
  },
};

const chosenBefore = { defaultValue: "Feature", defaultDropdownOpened: true } as const;

export const Deselects: Story = {
  args: { ...chosenBefore, allowDeselect: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(await option("Feature"));
    await waitFor(() => expect(sent(canvasElement)).toHaveValue(""));
  },
};

export const KeepsTheChosenOne: Story = {
  args: { ...chosenBefore, allowDeselect: false },
  play: async ({ canvasElement }) => {
    await userEvent.click(await option("Feature"));
    await isShut();
    await expect(sent(canvasElement)).toHaveValue("Feature");
  },
};

const tick = async () => (await option("Feature")).querySelector("svg");

export const TickAtTheLeft: Story = {
  args: { ...chosenBefore, withCheckIcon: true, checkIconPosition: "left" },
  play: async () => {
    await isShown();
    await expect((await tick())?.nextElementSibling).toHaveTextContent("Feature");
  },
};

export const TickAtTheRight: Story = {
  args: { ...chosenBefore, checkIconPosition: "right" },
  play: async () => {
    await isShown();
    await expect((await tick())?.previousElementSibling).toHaveTextContent("Feature");
  },
};

export const NoTick: Story = {
  args: { ...chosenBefore, withCheckIcon: false },
  play: async () => {
    await isShown();
    await expect(await tick()).toBeNull();
  },
};

const labelStarts = () =>
  new Set(labels.map((label) => Math.round(screen.getByText(label).getBoundingClientRect().left)))
    .size;

export const AlignedLabels: Story = {
  args: { ...chosenBefore, withAlignedLabels: true },
  play: async () => {
    await isShown();
    await expect(labelStarts()).toBe(1);
  },
};

export const LabelsAtTheStart: Story = {
  args: { ...chosenBefore, withAlignedLabels: false },
  play: async () => {
    await isShown();
    await expect(labelStarts()).toBe(2);
  },
};

export const OwnOptions: Story = {
  args: {
    ...chosenBefore,
    renderOption: ({ option: { label }, checked }) => (
      <span>
        {label.toLowerCase()}
        {checked ? ", chosen" : ""}
      </span>
    ),
  },
  play: async () => {
    await isShown();
    await expect(options()).toEqual(["bug", "feature, chosen", "question"]);
  },
};

export const SelectsTheFirstOption: Story = {
  args: { selectFirstOptionOnDropdownOpen: true },
  play: async () => {
    await userEvent.click(target());
    await waitFor(() => expect(marked()).toBe("Bug"));
  },
};

export const SelectsNoOptionItself: Story = {
  args: { selectFirstOptionOnDropdownOpen: false },
  play: async () => {
    await userEvent.click(target());
    await isShown();
    await expect(marked()).toBeUndefined();
  },
};

const many = Array.from({ length: 60 }, (_, index) => `Room ${index + 1}`);
const heightOfTheOptions = () =>
  screen.getByRole("listbox").closest<HTMLElement>("[data-scrollarea-viewport]")?.offsetHeight;

async function goesToTheLast({ args }: { args: { scrollBehavior?: ScrollBehavior } }) {
  await isShown();
  target().focus();
  const scrolled = spyOn(Element.prototype, "scrollIntoView");
  await userEvent.keyboard("{ArrowUp}");
  await waitFor(() => expect(marked()).toBe("Room 60"));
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

export const WithoutAScrollArea: Story = {
  args: { defaultDropdownOpened: true, withScrollArea: false },
  play: async () => {
    await isShown();
    await expect(heightOfTheOptions()).toBeUndefined();
  },
};

export const PropsOfTheComboboxAndTheHiddenInput: Story = {
  args: {
    ...chosenBefore,
    comboboxProps: { shadow: "xl", width: 320 },
    form: "elsewhere",
    hiddenInputProps: { title: "The hidden input" },
  },
  play: async ({ canvas }) => {
    await isShown();
    await expect(screen.getByRole("listbox").getBoundingClientRect().width).toBeGreaterThan(280);
    await expect(canvas.getByTitle("The hidden input")).toHaveValue("Feature");
    await expect(canvas.getByTitle("The hidden input")).toHaveAttribute("form", "elsewhere");
  },
};

const dropdown = () => document.querySelector<HTMLElement>(".osechi-ComboboxDropdown-root");

export const OwnLook: Story = {
  args: {
    defaultDropdownOpened: true,
    attributes: { dropdown: { "data-of": "labels" } },
    classes: { option: "own" },
    styles: { dropdown: { "border-radius": "3px" } },
    unstyled: false,
  },
  play: async () => {
    await isShown();
    await expect(await option("Bug")).toHaveClass("own");
    await expect(dropdown()).toHaveAttribute("data-of", "labels");
    await expect(dropdown()).toHaveStyle({ "border-radius": "3px" });
    await expect(dropdown()).not.toHaveStyle({ "background-color": "rgba(0, 0, 0, 0)" });
  },
};

export const Unstyled: Story = {
  args: { unstyled: true, dropdownOpened: true },
  play: async () => {
    await option("Bug");
    await expect(getComputedStyle(await option("Bug")).borderRadius).toBe("0px");
  },
};
