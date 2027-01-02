import { type MentionProps, Mentions, type MentionsProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, screen, spyOn, userEvent, waitFor } from "storybook/test";
import { fieldStoriesOf, inAContainer, inputStories, pointerEventsOf } from "#/input-plays.ts";
import { drawnIn } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const people = [
  { id: "ume", display: "Ume Sato", role: "Design" },
  { id: "matsu", display: "Matsu Ito", role: "Code" },
  { id: "take", display: "Take Mori", role: "Words" },
];
const tags = ["bug", "docs", "design"].map((id) => ({ id }));
const greeting = "Hey @[Ume Sato](ume), ";

const meta = {
  component: Mentions,
  argTypes: argTypesOf(Mentions),
  args: {
    "aria-label": "Email",
    placeholder: "Type @ to name a person, or # to add a tag",
    children: undefined,
  },
  render: (args) => (
    <Mentions {...args}>
      <Mentions.Mention data={people} />
      <Mentions.Mention trigger="#" data={tags} />
    </Mentions>
  ),
} satisfies ComponentMeta<typeof Mentions>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

const words = { error: "Write a comment", success: "Looks good" } as const;
const input = inputStories(words);
const box = inputStories({ ...words, role: "group", name: "The box" });

const onTheBox = <Args extends object>(args: Args) => ({
  ...args,
  attributes: { input: { role: "group", "aria-label": "The box" } },
});

const fieldStories = fieldStoriesOf();

const field = () => screen.getByLabelText<HTMLTextAreaElement | HTMLInputElement>("Email");
const options = () => screen.queryAllByRole("option").map((option) => option.textContent);
const option = (name: string) => screen.findByRole("option", { name });
const isShown = async () => drawnIn(await screen.findByRole("listbox"));
const suggests = (...names: string[]) => waitFor(() => expect(options()).toEqual(names));
const holds = (text: string) => waitFor(() => expect(field()).toHaveValue(text));
const marks = () =>
  [...document.querySelectorAll(".osechi-Mentions-highlight")].map((mark) => mark.textContent);
const ghost = () => document.querySelector(".osechi-Mentions-inlineSuggestionText")?.textContent;
const leftOf = (element: Element) => element.getBoundingClientRect().left;
const heightOf = (element: Element) => element.getBoundingClientRect().height;
const topOf = (element: Element) => element.getBoundingClientRect().top;
const dropdown = async () => {
  const list = await screen.findByRole("listbox");
  await drawnIn(list);
  const found = list.closest(".osechi-Mentions-dropdown");
  if (found === null) throw new Error("the list is in no dropdown");
  return found;
};
const typesAtTheEnd = async (text: string) => {
  field().focus();
  field().setSelectionRange(field().value.length, field().value.length);
  await userEvent.type(field(), text, { initialSelectionStart: field().value.length });
};

export const NamesAPerson: Story = {
  args: { onChange: fn(), onSelectionChange: fn() },
  play: async ({ args }) => {
    await typesAtTheEnd("Hey @ma");
    await suggests("Matsu Ito");
    await userEvent.click(await option("Matsu Ito"));
    await holds("Hey Matsu Ito");
    await expect(marks()).toEqual(["Matsu Ito"]);
    await expect(args.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        value: "Hey @[Matsu Ito](matsu)",
        plainTextValue: "Hey Matsu Ito",
        mentionId: "matsu",
      }),
    );
    await expect(args.onSelectionChange).toHaveBeenLastCalledWith({ start: 13, end: 13 }, [
      expect.objectContaining({ id: "matsu" }),
    ]);
  },
};

export const HeldByTheApp: Story = {
  args: { value: greeting, onChange: fn() },
  play: async ({ args }) => {
    await typesAtTheEnd("x");
    await expect(args.onChange).toHaveBeenCalledWith(
      expect.objectContaining({ value: `${greeting}x` }),
    );
    await holds("Hey Ume Sato, ");
  },
};

export const TwoTriggers: Story = {
  args: { defaultValue: greeting },
  play: async () => {
    await typesAtTheEnd("see #d");
    await suggests("docs", "design");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await holds("Hey Ume Sato, see design");
    await expect(marks()).toEqual(["Ume Sato", "design"]);
  },
};

export const OnlyShown: Story = {
  args: { mode: "static", defaultValue: greeting },
  play: async () => {
    await expect(field()).toHaveAttribute("readonly");
    await expect(marks()).toEqual(["Ume Sato"]);
  },
};

export const Interactive: Story = {
  args: { mode: "interactive", defaultValue: greeting },
  play: async () => {
    await expect(field()).not.toHaveAttribute("readonly");
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultValue: greeting },
  play: async () => {
    await typesAtTheEnd("@");
    await expect(field()).toHaveValue("Hey Ume Sato, ");
    await expect(options()).toEqual([]);
  },
};

export const NotReadOnly: Story = {
  args: { readOnly: false, defaultValue: greeting },
  play: async () => {
    await typesAtTheEnd("@");
    await suggests("Ume Sato", "Matsu Ito", "Take Mori");
  },
};

export const OneLine: Story = {
  args: { singleLine: true },
  play: async () => {
    await expect(field().tagName).toBe("INPUT");
    await expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "false");
    await typesAtTheEnd("@");
    await isShown();
    await expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "true");
  },
};

export const SeveralLines: Story = {
  args: { singleLine: false, minRows: 3, maxRows: 4 },
  play: async () => {
    await expect(field().tagName).toBe("TEXTAREA");
    const least = heightOf(field());
    await typesAtTheEnd("one{Enter}two{Enter}three{Enter}four{Enter}five{Enter}six");
    await waitFor(() => expect(heightOf(field())).toBeCloseTo((least / 3) * 4, 0));
  },
};

export const AtTheCaret: Story = {
  args: { anchorMode: "caret", defaultValue: greeting },
  play: async () => {
    await typesAtTheEnd("@");
    await expect(leftOf(await dropdown())).toBeGreaterThan(leftOf(field()) + 40);
  },
};

export const AlongTheField: Story = {
  args: { anchorMode: "left", defaultValue: greeting },
  play: async () => {
    await typesAtTheEnd("@");
    await expect(leftOf(await dropdown())).toBeLessThan(leftOf(field()) + 1);
  },
};

const roomAround: Story["decorators"] = [
  (Shown) => (
    <div data-testid="room" style={{ "padding-block": "12rem" }}>
      <Shown />
    </div>
  ),
];

const isAbove = async () => expect(topOf(await dropdown())).toBeLessThan(topOf(field()));
const isBelow = async () => expect(topOf(await dropdown())).toBeGreaterThan(topOf(field()));

export const Below: Story = {
  args: { suggestionsPlacement: "below" },
  decorators: roomAround,
  play: async () => {
    await typesAtTheEnd("@");
    await isBelow();
  },
};

export const Above: Story = {
  args: { suggestionsPlacement: "above" },
  decorators: roomAround,
  play: async () => {
    await typesAtTheEnd("@");
    await isAbove();
  },
};

export const WhereThereIsRoom: Story = {
  args: { suggestionsPlacement: "auto" },
  decorators: roomAround,
  play: async ({ canvas }) => {
    await typesAtTheEnd("@");
    await isBelow();
    await userEvent.keyboard("{Escape}");
    canvas.getByTestId("room").style.paddingBlock = "calc(100vh - 6rem) 0";
    await typesAtTheEnd("{Backspace}@");
    await isAbove();
  },
};

export const PaleText: Story = {
  args: { suggestionsDisplay: "inline" },
  play: async () => {
    await typesAtTheEnd("@ta");
    await waitFor(() => expect(ghost()).toBe("ke Mori"));
    await userEvent.keyboard("{Tab}");
    await holds("Take Mori");
  },
};

export const InAList: Story = {
  args: { suggestionsDisplay: "overlay" },
  play: async () => {
    await typesAtTheEnd("@ta");
    await suggests("Take Mori");
    await expect(ghost()).toBeUndefined();
  },
};

const withPeople = (data: MentionProps["data"]) => (args: MentionsProps) => (
  <Mentions {...args}>
    <Mentions.Mention data={data} />
  </Mentions>
);

export const NobodyFound: Story = {
  args: { nothingFoundMessage: "Nobody of that name" },
  play: async () => {
    await typesAtTheEnd("@zz");
    await drawnIn(await screen.findByText("Nobody of that name"));
  },
};

export const StillLoading: Story = {
  args: { loadingMessage: "Asking the office…" },
  render: withPeople(() => new Promise<never>(() => undefined)),
  play: async () => {
    await typesAtTheEnd("@u");
    await drawnIn(await screen.findByText("Asking the office…"));
  },
};

export const FailedToLoad: Story = {
  args: { errorMessage: "The office does not answer" },
  render: withPeople(() => Promise.reject(new Error("no answer"))),
  play: async () => {
    await typesAtTheEnd("@u");
    await drawnIn(await screen.findByText("The office does not answer"));
  },
};

export const EveryItem: Story = {
  args: { filter: false },
  play: async () => {
    await typesAtTheEnd("@zz");
    await suggests("Ume Sato", "Matsu Ito", "Take Mori");
  },
};

export const FoundByTheirWork: Story = {
  args: {
    filter: ({ query, items }) =>
      items.filter(({ role }) => String(role).toLowerCase().startsWith(query.toLowerCase())),
  },
  play: async () => {
    await typesAtTheEnd("@co");
    await suggests("Matsu Ito");
  },
};

export const DrawnMentions: Story = {
  args: {
    defaultValue: greeting,
    renderMention: ({ display, selectionState }) => (
      <span title={`${display}, ${selectionState ?? "not selected"}`}>{display}</span>
    ),
  },
  play: async () => {
    await expect(screen.getByTitle("Ume Sato, not selected")).toBeVisible();
    field().focus();
    field().setSelectionRange(6, 6);
    await drawnIn(await screen.findByTitle("Ume Sato, inside"));
  },
};

const manyPeople = Array.from({ length: 30 }, (_, at) => ({ id: `Person ${at + 1}` }));

const reachesTheLast = async ({ args }: { readonly args: MentionsProps }) => {
  await typesAtTheEnd("@");
  await expect(heightOf(await dropdown())).toBeLessThan(140);
  const scrolls = spyOn(Element.prototype, "scrollIntoView");
  await userEvent.keyboard("{ArrowUp}");
  const last = await option("Person 30");
  await expect(scrolls).toHaveBeenLastCalledWith(
    expect.objectContaining({ behavior: args.scrollBehavior }),
  );
  await waitFor(() =>
    expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      (last.closest(".osechi-Mentions-dropdown")?.getBoundingClientRect().bottom ?? 0) + 1,
    ),
  );
};

export const LowDropdown: Story = {
  args: { maxDropdownHeight: 120, scrollBehavior: "auto" },
  render: withPeople(manyPeople),
  play: reachesTheLast,
};

export const ScrollsSmoothly: Story = {
  args: { maxDropdownHeight: "7rem", scrollBehavior: "smooth" },
  render: withPeople(manyPeople),
  play: reachesTheLast,
};

export const ScrollsAtOnce: Story = {
  args: { maxDropdownHeight: 120, scrollBehavior: "instant" },
  render: withPeople(manyPeople),
  play: reachesTheLast,
};

export const NamesTheList: Story = {
  args: {
    a11ySuggestionsListLabel: "People and tags",
    comboboxProps: { shadow: "xl" },
    name: "comment",
    defaultValue: greeting,
  },
  play: async ({ canvasElement }) => {
    await typesAtTheEnd("@");
    await drawnIn(await screen.findByRole("listbox", { name: "People and tags" }));
    await expect(canvasElement.querySelector('input[name="comment"]')).toHaveValue(`${greeting}@`);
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

export const Pointer: Story = { args: onTheBox(box.Pointer.args), play: box.Pointer.play };

export const NotPointer: Story = { args: onTheBox(box.NotPointer.args), play: box.NotPointer.play };

export const LoadingOnTheRight: Story = {
  ...input.LoadingOnTheRight,
  play: input.LoadingOnTheRight.play,
};

export const LoadingOnTheLeft: Story = {
  ...input.LoadingOnTheLeft,
  play: input.LoadingOnTheLeft.play,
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
