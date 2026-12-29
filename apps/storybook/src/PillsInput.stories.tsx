import { Pill, PillsInput, type PillsInputProps } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fireEvent, userEvent } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { fieldStoriesOf, inputStories, pointerEventsOf } from "#/input-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

function Tastes(props: PillsInputProps) {
  const [tastes, setTastes] = createSignal<readonly string[]>(["Dashi", "Kelp"]);
  const [typed, setTyped] = createSignal("");
  const add = () => {
    const taste = typed().trim();
    if (taste !== "" && !tastes().includes(taste)) setTastes((held) => [...held, taste]);
    setTyped("");
  };
  return (
    <PillsInput {...props}>
      <Pill.Group disabled={props.disabled}>
        <For each={tastes()}>
          {(taste) => (
            <Pill
              withRemoveButton
              removeButtonProps={{ "aria-label": `Remove ${taste}` }}
              onRemove={() => setTastes((held) => held.filter((each) => each !== taste))}
            >
              {taste}
            </Pill>
          )}
        </For>
        <PillsInput.Field
          placeholder="Add a taste"
          value={typed()}
          onInput={(event) => setTyped(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.isComposing || event.keyCode === 229) return;
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
            if (event.key === "Backspace" && typed() === "") {
              setTastes((held) => held.slice(0, -1));
            }
          }}
        />
      </Pill.Group>
    </PillsInput>
  );
}

const meta = {
  component: PillsInput,
  argTypes: argTypesOf(PillsInput),
  args: { label: "Tastes", role: "group", "aria-label": "Chosen tastes" },
  render: (args) => <Tastes {...args} />,
} satisfies ComponentMeta<typeof PillsInput>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    const field = canvas.getByRole("textbox", { name: "Tastes" });
    await userEvent.click(canvas.getByText("Dashi"));
    await expect(field).toHaveFocus();
    await userEvent.keyboard("Miso");
    await fireEvent.keyDown(field, { key: "Enter", isComposing: true });
    await fireEvent.keyDown(field, { key: "Enter", keyCode: 229 });
    await expect(field).toHaveValue("Miso");
    await userEvent.keyboard("{Enter}");
    await expect(canvas.getByText("Miso")).toBeVisible();
    await expect(field).toHaveValue("");
    await userEvent.keyboard("{Backspace}{Backspace}");
    await expect(canvas.queryByText("Miso")).toBeNull();
    await expect(canvas.queryByText("Kelp")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Remove Dashi" }));
    await expect(canvas.getByRole("group").querySelectorAll("button")).toHaveLength(0);
  },
};

export const OnSeveralLines: Story = {
  args: { w: 220 },
  play: async ({ canvas }) => {
    const oneLine = 40;
    await expect(canvas.getByRole("group").offsetHeight).toBeGreaterThan(oneLine);
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeEnabled();
  },
};

export const LargeWithSections: Story = {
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
    for (const text of ["L", "R", "B"]) await expect(canvas.getByText(text)).toBeInTheDocument();
    await expect(canvas.getByText("Dashi").parentElement).toHaveAttribute("data-size", "lg");
  },
};

export const IdOfTheField: Story = {
  args: { id: "tastes" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Tastes" })).toHaveAttribute("id", "tastes");
    await expect(canvas.getByText("Tastes")).toHaveAttribute("for", "tastes");
    await expect(canvas.getByRole("group")).not.toHaveAttribute("id");
  },
};

export const InAContainer: Story = {
  args: { inputContainer: (frame) => <div data-testid="container">{frame}</div> },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("container")).toContainElement(canvas.getByRole("group"));
  },
};

const frame = inputStories({
  error: "Choose a taste",
  success: "Looks good",
  role: "group",
  name: "Chosen tastes",
});

const fieldStories = fieldStoriesOf("textbox", { label: "Tastes", error: "Choose a taste" });

const eventsOf = (...[side, value]: Parameters<typeof pointerEventsOf>) =>
  pointerEventsOf(side, value, "Chosen tastes");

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

export const InWrapperOrder: Story = {
  ...fieldStories.InWrapperOrder,
  play: fieldStories.InWrapperOrder.play,
};

export const DefaultVariant: Story = { ...frame.DefaultVariant, play: frame.DefaultVariant.play };

export const FilledVariant: Story = { ...frame.FilledVariant, play: frame.FilledVariant.play };

export const UnstyledVariant: Story = {
  ...frame.UnstyledVariant,
  play: frame.UnstyledVariant.play,
};

export const LoadingOnTheRight: Story = {
  ...frame.LoadingOnTheRight,
  play: frame.LoadingOnTheRight.play,
};

export const LoadingOnTheLeft: Story = {
  ...frame.LoadingOnTheLeft,
  play: frame.LoadingOnTheLeft.play,
};

export const NotLoading: Story = { ...frame.NotLoading, play: frame.NotLoading.play };

export const PropsOfTheSectionsAndTheRoot: Story = {
  ...frame.PropsOfTheSectionsAndTheRoot,
  play: frame.PropsOfTheSectionsAndTheRoot.play,
};

export const Pointer: Story = { ...frame.Pointer, play: frame.Pointer.play };

export const NotPointer: Story = { ...frame.NotPointer, play: frame.NotPointer.play };

export const WithErrorStyles: Story = {
  ...frame.WithErrorStyles,
  play: frame.WithErrorStyles.play,
};

export const WithoutErrorStyles: Story = {
  ...frame.WithoutErrorStyles,
  play: frame.WithoutErrorStyles.play,
};

export const WithSuccessStyles: Story = {
  ...frame.WithSuccessStyles,
  play: frame.WithSuccessStyles.play,
};

export const WithoutSuccessStyles: Story = {
  ...frame.WithoutSuccessStyles,
  play: frame.WithoutSuccessStyles.play,
};

export const GivesItsRoot: Story = { ...frame.GivesItsRoot, play: frame.GivesItsRoot.play };

export const LeftSectionMozInitial: Story = {
  ...eventsOf("left", "-moz-initial"),
  play: eventsOf("left", "-moz-initial").play,
};
export const LeftSectionAll: Story = {
  ...eventsOf("left", "all"),
  play: eventsOf("left", "all").play,
};
export const LeftSectionAuto: Story = {
  ...eventsOf("left", "auto"),
  play: eventsOf("left", "auto").play,
};
export const LeftSectionFill: Story = {
  ...eventsOf("left", "fill"),
  play: eventsOf("left", "fill").play,
};
export const LeftSectionInherit: Story = {
  ...eventsOf("left", "inherit"),
  play: eventsOf("left", "inherit").play,
};
export const LeftSectionInitial: Story = {
  ...eventsOf("left", "initial"),
  play: eventsOf("left", "initial").play,
};
export const LeftSectionNone: Story = {
  ...eventsOf("left", "none"),
  play: eventsOf("left", "none").play,
};
export const LeftSectionPainted: Story = {
  ...eventsOf("left", "painted"),
  play: eventsOf("left", "painted").play,
};
export const LeftSectionRevert: Story = {
  ...eventsOf("left", "revert"),
  play: eventsOf("left", "revert").play,
};
export const LeftSectionRevertLayer: Story = {
  ...eventsOf("left", "revert-layer"),
  play: eventsOf("left", "revert-layer").play,
};
export const LeftSectionStroke: Story = {
  ...eventsOf("left", "stroke"),
  play: eventsOf("left", "stroke").play,
};
export const LeftSectionUnset: Story = {
  ...eventsOf("left", "unset"),
  play: eventsOf("left", "unset").play,
};
export const LeftSectionVisible: Story = {
  ...eventsOf("left", "visible"),
  play: eventsOf("left", "visible").play,
};
export const LeftSectionVisibleFill: Story = {
  ...eventsOf("left", "visibleFill"),
  play: eventsOf("left", "visibleFill").play,
};
export const LeftSectionVisiblePainted: Story = {
  ...eventsOf("left", "visiblePainted"),
  play: eventsOf("left", "visiblePainted").play,
};
export const LeftSectionVisibleStroke: Story = {
  ...eventsOf("left", "visibleStroke"),
  play: eventsOf("left", "visibleStroke").play,
};
export const RightSectionMozInitial: Story = {
  ...eventsOf("right", "-moz-initial"),
  play: eventsOf("right", "-moz-initial").play,
};
export const RightSectionAll: Story = {
  ...eventsOf("right", "all"),
  play: eventsOf("right", "all").play,
};
export const RightSectionAuto: Story = {
  ...eventsOf("right", "auto"),
  play: eventsOf("right", "auto").play,
};
export const RightSectionFill: Story = {
  ...eventsOf("right", "fill"),
  play: eventsOf("right", "fill").play,
};
export const RightSectionInherit: Story = {
  ...eventsOf("right", "inherit"),
  play: eventsOf("right", "inherit").play,
};
export const RightSectionInitial: Story = {
  ...eventsOf("right", "initial"),
  play: eventsOf("right", "initial").play,
};
export const RightSectionNone: Story = {
  ...eventsOf("right", "none"),
  play: eventsOf("right", "none").play,
};
export const RightSectionPainted: Story = {
  ...eventsOf("right", "painted"),
  play: eventsOf("right", "painted").play,
};
export const RightSectionRevert: Story = {
  ...eventsOf("right", "revert"),
  play: eventsOf("right", "revert").play,
};
export const RightSectionRevertLayer: Story = {
  ...eventsOf("right", "revert-layer"),
  play: eventsOf("right", "revert-layer").play,
};
export const RightSectionStroke: Story = {
  ...eventsOf("right", "stroke"),
  play: eventsOf("right", "stroke").play,
};
export const RightSectionUnset: Story = {
  ...eventsOf("right", "unset"),
  play: eventsOf("right", "unset").play,
};
export const RightSectionVisible: Story = {
  ...eventsOf("right", "visible"),
  play: eventsOf("right", "visible").play,
};
export const RightSectionVisibleFill: Story = {
  ...eventsOf("right", "visibleFill"),
  play: eventsOf("right", "visibleFill").play,
};
export const RightSectionVisiblePainted: Story = {
  ...eventsOf("right", "visiblePainted"),
  play: eventsOf("right", "visiblePainted").play,
};
export const RightSectionVisibleStroke: Story = {
  ...eventsOf("right", "visibleStroke"),
  play: eventsOf("right", "visibleStroke").play,
};
