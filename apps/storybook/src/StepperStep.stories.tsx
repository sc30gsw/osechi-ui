import { Stepper, type StepperStepProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stepper.Step,
  argTypes: argTypesOf(Stepper.Step),
  args: { label: "Address", description: "Where to send", children: "Write your address." },
  render: (args: StepperStepProps) => (
    <Stepper defaultActive={1} allowNextStepsSelect={args.allowStepSelect !== true}>
      <Stepper.Step label="Account">Choose a name.</Stepper.Step>
      <Stepper.Step {...args} />
      <Stepper.Step label="Payment">Write the number of your card.</Stepper.Step>
    </Stepper>
  ),
} satisfies ComponentMeta<typeof Stepper.Step>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const target = (canvas: Canvas) => canvas.getByRole("button", { name: /Address/ });

function partOf(canvas: Canvas, name: string): HTMLElement {
  const part = target(canvas).querySelector<HTMLElement>(`.osechi-StepperStep-${name}`);
  if (part === null) throw new Error(`${name} is not drawn.`);
  return part;
}

const iconIsLeftOfTheLabel = (canvas: Canvas) =>
  partOf(canvas, "stepIcon").getBoundingClientRect().left <
  partOf(canvas, "stepLabel").getBoundingClientRect().left;

const lookOf = (element: Element) => getComputedStyle(element);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { iconPosition: "left", loading: false, withIcon: true },
  play: async ({ canvas, userEvent }) => {
    await expect(target(canvas)).toHaveAttribute("aria-current", "step");
    await expect(canvas.getByText("Write your address.")).toBeVisible();
    await expect(partOf(canvas, "stepIcon").textContent).toBe("2");
    await expect(iconIsLeftOfTheLabel(canvas)).toBe(true);
    await userEvent.click(canvas.getByRole("button", { name: /Account/ }));
    await expect(target(canvas)).not.toHaveAttribute("aria-current");
  },
};

export const Loading: Story = {
  args: { loading: true, color: "rgb(0, 100, 0)" },
  play: async ({ canvas }) => {
    await expect(partOf(canvas, "stepLoader").getBoundingClientRect().height).toBe(18);
    await expect(partOf(canvas, "stepIcon").textContent).toBe("");
  },
};

export const OwnColorAndSize: Story = {
  args: { color: "rgb(0, 100, 0)", iconSize: 60, state: "stepCompleted" },
  play: async ({ canvas }) => {
    const icon = partOf(canvas, "stepIcon");
    await expect(lookOf(icon).backgroundColor).toBe("rgb(0, 100, 0)");
    await expect(icon.offsetHeight).toBe(60);
  },
};

export const OwnIcons: Story = {
  args: { icon: "○", progressIcon: "◐", completedIcon: "●" },
  play: async ({ canvas, userEvent }) => {
    const icon = () => partOf(canvas, "stepIcon").textContent;
    await expect(icon()).toBe("◐");
    await userEvent.click(canvas.getByRole("button", { name: /Payment/ }));
    await waitFor(() => expect(icon()).toBe("●"));
    await userEvent.click(canvas.getByRole("button", { name: /Account/ }));
    await waitFor(() => expect(icon()).toBe("○"));
  },
};

export const WithoutIcon: Story = {
  args: { withIcon: false },
  play: async ({ canvas }) => {
    await expect(target(canvas).querySelector(".osechi-StepperStep-stepIcon")).toBeNull();
  },
};

export const OwnNumber: Story = {
  args: { step: 8, state: "stepProgress" },
  play: async ({ canvas }) => {
    await expect(partOf(canvas, "stepIcon").textContent).toBe("9");
  },
};

export const TakesNoPress: Story = {
  args: { allowStepClick: false },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Account/ }));
    await userEvent.click(target(canvas));
    await expect(target(canvas)).not.toHaveAttribute("aria-current");
    await expect(lookOf(target(canvas)).cursor).toBe("default");
  },
};

export const LineUnderIt: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    await expect(partOf(canvas, "verticalSeparator")).toBeInTheDocument();
  },
};

export const NoLine: Story = {
  args: { orientation: "horizontal" },
  play: async ({ canvas }) => {
    await expect(target(canvas).querySelector(".osechi-StepperStep-verticalSeparator")).toBeNull();
  },
};

export const IconOnTheRight: Story = {
  args: { iconPosition: "right" },
  play: async ({ canvas }) => {
    await expect(iconIsLeftOfTheLabel(canvas)).toBe(false);
  },
};

export const ShownInactive: Story = {
  args: { state: "stepInactive" },
  play: async ({ canvas }) => {
    await expect(target(canvas)).not.toHaveAttribute("data-progress");
    await expect(target(canvas)).not.toHaveAttribute("data-completed");
  },
};

export const TakesAPress: Story = {
  args: { allowStepClick: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Account/ }));
    await userEvent.click(target(canvas));
    await expect(target(canvas)).toHaveAttribute("aria-current", "step");
  },
};

export const Selectable: Story = {
  args: { allowStepSelect: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: /Account/ }));
    await expect(canvas.getByRole("button", { name: /Payment/ })).toHaveAttribute("tabindex", "-1");
    await userEvent.click(target(canvas));
    await expect(target(canvas)).toHaveAttribute("aria-current", "step");
  },
};

export const NotSelectable: Story = {
  args: { allowStepSelect: false },
  play: async ({ canvas }) => {
    await expect(target(canvas)).toHaveAttribute("tabindex", "-1");
  },
};

const everyState = everyValueOf(meta, "state");
export const EveryState: Story = { ...everyState, play: everyState.play };

const everyPosition = everyValueOf(meta, "iconPosition");
export const EveryIconPosition: Story = { ...everyPosition, play: everyPosition.play };

const everyOrientation = everyValueOf(meta, "orientation");
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };

const everyIcon = everyValueOf(meta, "withIcon");
export const EveryWithIcon: Story = { ...everyIcon, play: everyIcon.play };

const everyLoading = everyValueOf(meta, "loading");
export const EveryLoading: Story = { ...everyLoading, play: everyLoading.play };

const everyClick = everyValueOf(meta, "allowStepClick");
export const EveryAllowStepClick: Story = { ...everyClick, play: everyClick.play };

const everySelect = everyValueOf(meta, "allowStepSelect");
export const EveryAllowStepSelect: Story = { ...everySelect, play: everySelect.play };
