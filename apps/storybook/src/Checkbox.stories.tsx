import { Button, Checkbox, type CheckboxIconProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const meta = {
  component: Checkbox,
  argTypes: argTypesOf(Checkbox),
  args: { label: "Send me the newsletter" },
} satisfies ComponentMeta<typeof Checkbox>;

export default meta;

type Story = ComponentStory<typeof meta>;

function looksAs(variant: "filled" | "outline" | "light"): NonNullable<Story["play"]> {
  return async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox").closest("[data-variant]")).toHaveAttribute(
      "data-variant",
      variant,
    );
  };
}

function colourOfTheIcon(box: HTMLElement): string {
  return getComputedStyle(box.nextElementSibling as Element).color;
}

export const Configurator: Story = configuratorOf(meta);

const white = "rgb(255, 255, 255)";

export const Default: Story = {
  args: { onChange: fn(), onClick: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole("checkbox", { name: "Send me the newsletter" });
    await userEvent.click(canvas.getByText("Send me the newsletter"));
    await expect(box).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const TickedFirst: Story = {
  args: { defaultChecked: true },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toBeChecked();
    await userEvent.click(box);
    await expect(box).not.toBeChecked();
  },
};

export const HeldByTheApp: Story = {
  args: { checked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole("checkbox");
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(box).toBeChecked());
  },
};

export const HeldUntickedByTheApp: Story = {
  args: { checked: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).not.toBeChecked();
    await userEvent.click(box);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(box).not.toBeChecked());
  },
};

export const WithEverySwitchOff: Story = {
  args: { defaultChecked: false, indeterminate: false, readOnly: false, disabled: false },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toBeEnabled();
    await expect(box).not.toBePartiallyChecked();
    await expect(box).not.toBeChecked();
    await userEvent.click(box);
    await expect(box).toBeChecked();
  },
};

export const PartlyTicked: Story = {
  args: { indeterminate: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBePartiallyChecked();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultChecked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const box = canvas.getByRole("checkbox");
    await userEvent.click(box);
    await expect(box).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox")).toBeDisabled();
  },
};

export const WithMessages: Story = {
  args: { description: "Once a month", error: "We need an address first" },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toBeInvalid();
    await expect(box).toHaveAccessibleDescription("Once a month We need an address first");
  },
};

export const WithErrorStyles: Story = {
  args: { error: true, withErrorStyles: true },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole("checkbox")).borderTopWidth).toBe("2px");
  },
};

export const WithoutErrorStyles: Story = {
  args: { error: true, withErrorStyles: false },
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    await expect(box).toBeInvalid();
    await expect(getComputedStyle(box).borderTopWidth).toBe("1px");
  },
};

export const LabelAtTheRight: Story = {
  args: { labelPosition: "right" },
  play: async ({ canvas }) => {
    const [box, label] = [canvas.getByRole("checkbox"), canvas.getByText("Send me the newsletter")];
    await expect(label.getBoundingClientRect().left).toBeGreaterThan(
      box.getBoundingClientRect().left,
    );
  },
};

export const LabelAtTheLeft: Story = {
  args: { labelPosition: "left" },
  play: async ({ canvas }) => {
    const [box, label] = [canvas.getByRole("checkbox"), canvas.getByText("Send me the newsletter")];
    await expect(label.getBoundingClientRect().left).toBeLessThan(box.getBoundingClientRect().left);
  },
};

export const Filled: Story = {
  args: { variant: "filled", defaultChecked: true },
  play: looksAs("filled"),
};

export const Outline: Story = {
  args: { variant: "outline", defaultChecked: true },
  play: looksAs("outline"),
};

export const Light: Story = {
  args: { variant: "light", defaultChecked: true },
  play: looksAs("light"),
};

export const Large: Story = {
  args: { size: "xl", radius: "xs", defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox").getBoundingClientRect().width).toBe(30);
  },
};

export const Colours: Story = {
  args: { color: "yellow", autoContrast: true, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByRole("checkbox"))).not.toBe(white);
  },
};

export const WhiteIcon: Story = {
  args: { color: "yellow", autoContrast: false, defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(colourOfTheIcon(canvas.getByRole("checkbox"))).toBe(white);
  },
};

export const ColourOfTheIcon: Story = {
  args: { iconColor: "yellow", autoContrast: false, defaultChecked: true },
};

function Heart(props: CheckboxIconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width={props.width} height={props.height}>
      <path
        fill="currentColor"
        d="M12 21 3.5 12.5a5.5 5.5 0 0 1 8.5-7 5.5 5.5 0 0 1 8.5 7Z"
        data-testid="heart"
      />
    </svg>
  );
}

export const OwnIcon: Story = {
  args: { icon: Heart, defaultChecked: true, color: "red", size: "lg" },
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("heart")).toBeVisible();
  },
};

export const PropsOfTheRoot: Story = {
  args: { rootRef: fn(), wrapperProps: { title: "The root" } },
  play: async ({ args, canvas }) => {
    await expect(args.rootRef).toHaveBeenCalledWith(canvas.getByTitle("The root"));
  },
};

export const InAForm: Story = {
  args: { name: "newsletter", value: "monthly", defaultChecked: true, required: true },
  render: (args) => (
    <form data-testid="form">
      <Checkbox {...args} />
      <Button type="reset">Reset</Button>
    </form>
  ),
  play: async ({ canvas }) => {
    const box = canvas.getByRole("checkbox");
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect(new FormData(form).get("newsletter")).toBe("monthly");
    await userEvent.click(box);
    await expect(form.checkValidity()).toBe(false);
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await expect(box).toBeChecked();
  },
};
