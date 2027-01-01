import { Button, createStepper, Group, Stepper, type StepperProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { everyValueOf } from "#/every-value.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const still = { "--osechi-duration-normal": "0s" } as const;

const meta = {
  component: Stepper,
  argTypes: argTypesOf(Stepper),
  args: { defaultActive: 1, onActiveChange: fn(), onStepClick: fn() },
  render: (args: StepperProps) => (
    <div style={still}>
      <Stepper {...args}>
        <Stepper.Step label="Account" description="Create it">
          Choose a name and a password.
        </Stepper.Step>
        <Stepper.Step label="Address" description="Where to send">
          Write your address.
        </Stepper.Step>
        <Stepper.Step label="Payment" description="Pay by card">
          Write the number of your card.
        </Stepper.Step>
        <Stepper.Completed>All done.</Stepper.Completed>
      </Stepper>
    </div>
  ),
} satisfies ComponentMeta<typeof Stepper>;

export default meta;

type Story = ComponentStory<typeof meta>;

type Canvas = Parameters<NonNullable<Story["play"]>>[0]["canvas"];

const step = (canvas: Canvas, name: RegExp) => canvas.getByRole("button", { name });

function partOf(within: Element, name: string): HTMLElement {
  const part = within.querySelector<HTMLElement>(`.osechi-${name}`);
  if (part === null) throw new Error(`${name} is not drawn.`);
  return part;
}

const iconOf = (canvas: Canvas, name: RegExp) => partOf(step(canvas, name), "StepperStep-stepIcon");

const lookOf = (element: Element) => getComputedStyle(element);

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: {
    allowNextStepsSelect: true,
    iconPosition: "left",
    keepMounted: false,
    labelPosition: "right",
    orientation: "horizontal",
  },
  play: async ({ args, canvas, userEvent }) => {
    await expect(step(canvas, /Address/)).toHaveAttribute("aria-current", "step");
    await expect(canvas.getByText("Write your address.")).toBeVisible();
    const icon = iconOf(canvas, /Address/).getBoundingClientRect();
    const label = canvas.getByText("Address").getBoundingClientRect();
    await expect(label.left).toBeGreaterThan(icon.right);
    await expect(label.top).toBeLessThan(icon.bottom);
    await expect(iconOf(canvas, /Payment/).getBoundingClientRect().top).toBe(icon.top);
    await userEvent.click(step(canvas, /Payment/));
    await expect(await canvas.findByText("Write the number of your card.")).toBeVisible();
    await expect(canvas.queryByText("Write your address.")).toBeNull();
    await expect(args.onActiveChange).toHaveBeenCalledWith(2);
    await expect(args.onStepClick).toHaveBeenCalledWith(2);
  },
};

export const Completed: Story = {
  args: { defaultActive: 3 },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("All done.")).toBeVisible();
    await expect(iconOf(canvas, /Payment/).querySelectorAll("svg")).toHaveLength(1);
  },
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  play: async ({ canvas }) => {
    const [account, address] = [/Account/, /Address/].map((name) =>
      iconOf(canvas, name).getBoundingClientRect(),
    );
    await expect(address.left).toBe(account.left);
    const line = partOf(step(canvas, /Account/), "StepperStep-verticalSeparator");
    const { top, bottom } = line.getBoundingClientRect();
    await expect(top).toBeGreaterThanOrEqual(account.bottom);
    await expect(bottom).toBeLessThanOrEqual(address.top);
  },
};

export const LabelBelow: Story = {
  args: { labelPosition: "bottom" },
  play: async ({ canvas }) => {
    await expect(
      partOf(step(canvas, /Address/), "StepperStep-stepBody").getBoundingClientRect().top,
    ).toBeGreaterThan(iconOf(canvas, /Address/).getBoundingClientRect().bottom);
  },
};

export const IconOnTheRight: Story = {
  args: { iconPosition: "right" },
  play: async ({ canvas }) => {
    await expect(iconOf(canvas, /Address/).getBoundingClientRect().left).toBeGreaterThan(
      canvas.getByText("Address").getBoundingClientRect().right,
    );
  },
};

export const Narrow: Story = {
  args: { w: 320, wrap: true },
  play: async ({ canvas }) => {
    const [account, payment] = [/Account/, /Payment/].map((name) =>
      step(canvas, name).getBoundingClientRect(),
    );
    await expect(payment.top).toBeGreaterThanOrEqual(account.bottom);
    await expect(payment.right).toBeLessThanOrEqual(account.left + 320);
  },
};

export const OnOneLine: Story = {
  args: { w: 320, wrap: false },
  play: async ({ canvas }) => {
    await expect(step(canvas, /Payment/).getBoundingClientRect().top).toBeLessThan(
      step(canvas, /Account/).getBoundingClientRect().bottom,
    );
  },
};

export const RightToLeft: Story = {
  args: { dir: "rtl" },
  play: async ({ canvas }) => {
    await expect(step(canvas, /Address/).getBoundingClientRect().right).toBeLessThan(
      step(canvas, /Account/).getBoundingClientRect().left,
    );
  },
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
        <Stepper size={size} defaultActive={1}>
          <Stepper.Step label={`First ${size}`} />
          <Stepper.Step label={`Second ${size}`} />
        </Stepper>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    const heights = ["xs", "sm", "md", "lg", "xl"].map(
      (size) => iconOf(canvas, new RegExp(`Second ${size}`)).offsetHeight,
    );
    await expect(heights).toEqual([28, 32, 36, 42, 48]);
  },
};

export const ColorAndRadius: Story = {
  args: { color: "rgb(0, 100, 0)", radius: 6, iconSize: 50, contentPadding: 40 },
  play: async ({ canvas }) => {
    const done = iconOf(canvas, /Account/);
    await expect(lookOf(done).backgroundColor).toBe("rgb(0, 100, 0)");
    await expect(lookOf(done).borderTopLeftRadius).toBe("6px");
    await expect(done.offsetHeight).toBe(50);
    await expect(lookOf(canvas.getByText("Write your address.")).paddingTop).toBe("40px");
  },
};

export const WhiteTick: Story = {
  args: { color: "rgb(0, 100, 0)", autoContrast: false },
  play: async ({ canvas }) => {
    await expect(lookOf(iconOf(canvas, /Account/)).color).toBe("rgb(255, 255, 255)");
  },
};

export const ContrastingTick: Story = {
  args: { color: "rgb(255, 255, 0)", autoContrast: true },
  play: async ({ canvas }) => {
    await expect(lookOf(iconOf(canvas, /Account/)).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const Icons: Story = {
  args: { icon: "○", progressIcon: "◐", completedIcon: "●" },
  play: async ({ canvas }) => {
    await expect(
      [/Account/, /Address/, /Payment/].map((name) => iconOf(canvas, name).textContent),
    ).toEqual(["●", "◐", "○"]);
  },
};

export const PreviousStepsOnly: Story = {
  args: { allowNextStepsSelect: false },
  play: async ({ canvas, userEvent }) => {
    await expect(step(canvas, /Payment/)).toHaveAttribute("tabindex", "-1");
    await userEvent.click(step(canvas, /Payment/));
    await expect(step(canvas, /Address/)).toHaveAttribute("aria-current", "step");
    await userEvent.click(step(canvas, /Account/));
    await expect(step(canvas, /Account/)).toHaveAttribute("aria-current", "step");
  },
};

export const ShownOnly: Story = {
  args: { active: 1, onActiveChange: undefined, onStepClick: undefined },
  play: async ({ canvas }) => {
    await expect(step(canvas, /Account/)).toHaveAttribute("tabindex", "-1");
    await expect(lookOf(step(canvas, /Account/)).cursor).toBe("default");
  },
};

export const Kept: Story = {
  args: { keepMounted: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Write your address.")).toBeVisible();
    await expect(canvas.getByText("Write the number of your card.")).not.toBeVisible();
  },
};

export const Controller: Story = {
  render: (args: StepperProps) => {
    const checkout = createStepper();
    return (
      <>
        <Stepper {...args} controller={checkout}>
          <Stepper.Step label="Cart">Look at your cart.</Stepper.Step>
          <Stepper.Step label="Payment">Pay for it.</Stepper.Step>
          <Stepper.Completed>Thank you.</Stepper.Completed>
        </Stepper>
        <Group mt="md">
          <Button variant="default" disabled={checkout.isFirst()} onClick={checkout.previous}>
            Back
          </Button>
          <Button onClick={checkout.next}>{checkout.isLast() ? "Pay" : "Next"}</Button>
        </Group>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole("button", { name: "Back" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Pay" }));
    await expect(await canvas.findByText("Thank you.")).toBeVisible();
  },
};

const everyOrientation = everyValueOf(meta, "orientation");
export const EveryOrientation: Story = { ...everyOrientation, play: everyOrientation.play };

const everyIconPosition = everyValueOf(meta, "iconPosition");
export const EveryIconPosition: Story = { ...everyIconPosition, play: everyIconPosition.play };

const everyLabelPosition = everyValueOf(meta, "labelPosition");
export const EveryLabelPosition: Story = { ...everyLabelPosition, play: everyLabelPosition.play };

const everySize = everyValueOf(meta, "size");
export const EverySize: Story = { ...everySize, play: everySize.play };

const everyWrap = everyValueOf(meta, "wrap", { args: { w: 320 } });
export const EveryWrap: Story = { ...everyWrap, play: everyWrap.play };

const everyContrast = everyValueOf(meta, "autoContrast", { args: { color: "rgb(255, 255, 0)" } });
export const EveryAutoContrast: Story = { ...everyContrast, play: everyContrast.play };

const everySelect = everyValueOf(meta, "allowNextStepsSelect");
export const EveryAllowNextStepsSelect: Story = { ...everySelect, play: everySelect.play };

const everyKept = everyValueOf(meta, "keepMounted");
export const EveryKeepMounted: Story = { ...everyKept, play: everyKept.play };
