import { InputBase, type InputBaseProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: InputBase,
  argTypes: argTypesOf(InputBase),
  args: { "aria-label": "Email", type: "email", placeholder: "you@example.com" },
} satisfies ComponentMeta<typeof InputBase>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {};

export const Typed: Story = {
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox", { name: "Email" });
    await userEvent.type(input, "someone@example.com");
    await expect(input).toHaveValue("someone@example.com");
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeDisabled();
  },
};

export const Enabled: Story = {
  args: { disabled: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toBeEnabled();
  },
};

export const Labelled: Story = {
  args: { label: "Email address", description: "We keep it private" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAccessibleDescription("We keep it private");
  },
};

export const WithError: Story = {
  args: { label: "Email address", error: "Enter an address" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(input).toHaveAccessibleDescription("Enter an address");
  },
};

export const WithSuccess: Story = {
  args: { label: "Email address", success: "Looks good" },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    await expect(input).toHaveAccessibleDescription("Looks good");
  },
};

export const Required: Story = {
  args: { label: "Email address", required: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toBeRequired();
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const NotRequired: Story = {
  args: { label: "Email address", required: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).not.toBeRequired();
  },
};

export const WithAsterisk: Story = {
  args: { label: "Email address", withAsterisk: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("*")).toBeInTheDocument();
  },
};

export const WithoutAsterisk: Story = {
  args: { label: "Email address", required: true, withAsterisk: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("*")).toBeNull();
  },
};

export const LabelElement: Story = {
  args: { label: "Email address", labelElement: "label" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email address").tagName).toBe("LABEL");
  },
};

export const LabelAsDiv: Story = {
  args: { label: "Email address", labelElement: "div" },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Email address").tagName).toBe("DIV");
  },
};

export const DefaultVariant: Story = {
  args: { variant: "default" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "default",
    );
  },
};

export const FilledVariant: Story = {
  args: { variant: "filled" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "filled",
    );
  },
};

export const UnstyledVariant: Story = {
  args: { variant: "unstyled" },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute(
      "data-variant",
      "unstyled",
    );
  },
};

export const LoadingOnTheRight: Story = {
  args: { loading: true, loadingPosition: "right", loaderProps: { size: "sm" } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="right"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="left"]')).toBeNull();
  },
};

export const LoadingOnTheLeft: Story = {
  args: { loading: true, loadingPosition: "left" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-position="left"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[data-position="right"]')).toBeNull();
  },
};

export const NotLoading: Story = {
  args: { loading: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("[data-position]")).toBeNull();
  },
};

export const Sections: Story = {
  args: {
    leftSection: "L",
    leftSectionWidth: 40,
    rightSection: "R",
    rightSectionWidth: 40,
    bottomSection: "B",
    size: "lg",
    radius: "xs",
    inputSize: "20",
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("L")).toBeInTheDocument();
    await expect(canvas.getByText("R")).toBeInTheDocument();
    await expect(canvas.getByText("B")).toBeInTheDocument();
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("size", "20");
  },
};

export const Pointer: Story = {
  args: { pointer: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-pointer");
  },
};

export const NotPointer: Story = {
  args: { pointer: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-pointer",
    );
  },
};

export const Multiline: Story = {
  args: { multiline: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-multiline");
  },
};

export const SingleLine: Story = {
  args: { multiline: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-multiline",
    );
  },
};

export const WithAria: Story = {
  args: { label: "Email address", description: "We keep it private", withAria: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).toHaveAttribute("aria-describedby");
  },
};

export const WithoutAria: Story = {
  args: { label: "Email address", description: "We keep it private", withAria: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
  },
};

export const WithErrorStyles: Story = {
  args: { error: "Enter an address", withErrorStyles: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-error");
  },
};

export const WithoutErrorStyles: Story = {
  args: { error: "Enter an address", withErrorStyles: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute("data-error");
  },
};

export const WithSuccessStyles: Story = {
  args: { success: "Looks good", withSuccessStyles: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).toHaveAttribute("data-success");
  },
};

export const WithoutSuccessStyles: Story = {
  args: { success: "Looks good", withSuccessStyles: false },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("textbox", { name: "Email" })).not.toHaveAttribute(
      "data-success",
    );
  },
};

export const InWrapperOrder: Story = {
  args: {
    label: "Email address",
    description: "We keep it private",
    inputWrapperOrder: ["input", "description", "label"],
  },
  play: async ({ canvas }) => {
    const input = canvas.getByRole("textbox");
    const label = canvas.getByText("Email address");
    await expect(input.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(
      0,
    );
  },
};

export const InAContainer: Story = {
  args: {
    inputContainer: (field) => <div data-testid="container">{field}</div>,
  },
  play: async ({ canvas }) => {
    const container = canvas.getByTestId("container");
    await expect(within(container).getByRole("textbox", { name: "Email" })).toBeInTheDocument();
  },
};

export const GivesItsRoot: Story = {
  args: { rootRef: fn() },
  play: async ({ args }) => {
    await expect(args.rootRef).toHaveBeenCalledOnce();
  },
};

function givenInlineBy(element: Element, property: string): string | undefined {
  const holder = element.closest(`[style*="${property}"]`);
  return holder instanceof HTMLElement ? holder.style.getPropertyValue(property) : undefined;
}

type PointerEvents = NonNullable<InputBaseProps["leftSectionPointerEvents"]>;

function pointerEventsOf(side: "left" | "right", value: PointerEvents): Story {
  const variable = `--sx-input-${side}-section-pointer-events`;
  return {
    args:
      side === "left"
        ? { leftSection: "L", leftSectionPointerEvents: value }
        : { rightSection: "R", rightSectionPointerEvents: value },
    play: async ({ canvas }) => {
      const input = canvas.getByRole("textbox", { name: "Email" });
      await expect(givenInlineBy(input, variable)).toBe(value);
    },
  };
}

export const LeftSectionMozInitial: Story = pointerEventsOf("left", "-moz-initial");
export const LeftSectionAll: Story = pointerEventsOf("left", "all");
export const LeftSectionAuto: Story = pointerEventsOf("left", "auto");
export const LeftSectionFill: Story = pointerEventsOf("left", "fill");
export const LeftSectionInherit: Story = pointerEventsOf("left", "inherit");
export const LeftSectionInitial: Story = pointerEventsOf("left", "initial");
export const LeftSectionNone: Story = pointerEventsOf("left", "none");
export const LeftSectionPainted: Story = pointerEventsOf("left", "painted");
export const LeftSectionRevert: Story = pointerEventsOf("left", "revert");
export const LeftSectionRevertLayer: Story = pointerEventsOf("left", "revert-layer");
export const LeftSectionStroke: Story = pointerEventsOf("left", "stroke");
export const LeftSectionUnset: Story = pointerEventsOf("left", "unset");
export const LeftSectionVisible: Story = pointerEventsOf("left", "visible");
export const LeftSectionVisibleFill: Story = pointerEventsOf("left", "visibleFill");
export const LeftSectionVisiblePainted: Story = pointerEventsOf("left", "visiblePainted");
export const LeftSectionVisibleStroke: Story = pointerEventsOf("left", "visibleStroke");
export const RightSectionMozInitial: Story = pointerEventsOf("right", "-moz-initial");
export const RightSectionAll: Story = pointerEventsOf("right", "all");
export const RightSectionAuto: Story = pointerEventsOf("right", "auto");
export const RightSectionFill: Story = pointerEventsOf("right", "fill");
export const RightSectionInherit: Story = pointerEventsOf("right", "inherit");
export const RightSectionInitial: Story = pointerEventsOf("right", "initial");
export const RightSectionNone: Story = pointerEventsOf("right", "none");
export const RightSectionPainted: Story = pointerEventsOf("right", "painted");
export const RightSectionRevert: Story = pointerEventsOf("right", "revert");
export const RightSectionRevertLayer: Story = pointerEventsOf("right", "revert-layer");
export const RightSectionStroke: Story = pointerEventsOf("right", "stroke");
export const RightSectionUnset: Story = pointerEventsOf("right", "unset");
export const RightSectionVisible: Story = pointerEventsOf("right", "visible");
export const RightSectionVisibleFill: Story = pointerEventsOf("right", "visibleFill");
export const RightSectionVisiblePainted: Story = pointerEventsOf("right", "visiblePainted");
export const RightSectionVisibleStroke: Story = pointerEventsOf("right", "visibleStroke");
