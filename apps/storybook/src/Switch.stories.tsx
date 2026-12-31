import { Button, Card, Divider, Stack, Switch } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

const name = "Send me the newsletter";

const meta = {
  component: Switch,
  argTypes: argTypesOf(Switch),
  args: { label: name },
} satisfies ComponentMeta<typeof Switch>;

export default meta;

type Story = ComponentStory<typeof meta>;

const trackOf = (control: HTMLElement) => control.nextElementSibling as HTMLElement;

const thumbOf = (control: HTMLElement) => trackOf(control).firstElementChild as HTMLElement;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  args: { onChange: fn(), onClick: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("switch", { name });
    await userEvent.click(canvas.getByText(name));
    await expect(control).toBeChecked();
    await expect(args.onChange).toHaveBeenCalledOnce();
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const OnFirst: Story = {
  args: { defaultChecked: true },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch");
    await expect(control).toBeChecked();
    await userEvent.click(control);
    await expect(control).not.toBeChecked();
  },
};

export const HeldOnByTheApp: Story = {
  args: { checked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("switch");
    await userEvent.click(control);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(control).toBeChecked());
  },
};

export const HeldOffByTheApp: Story = {
  args: { checked: false, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("switch");
    await userEvent.click(control);
    await expect(args.onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(control).not.toBeChecked());
  },
};

export const WithEverySwitchOff: Story = {
  args: { defaultChecked: false, readOnly: false, disabled: false },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch");
    await expect(control).toBeEnabled();
    await expect(control).not.toBeChecked();
    await userEvent.click(control);
    await expect(control).toBeChecked();
  },
};

export const ReadOnly: Story = {
  args: { readOnly: true, defaultChecked: true, onChange: fn() },
  play: async ({ args, canvas }) => {
    const control = canvas.getByRole("switch");
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await expect(args.onChange).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { disabled: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("switch")).toBeDisabled();
  },
};

export const DisabledOn: Story = {
  args: { disabled: true, defaultChecked: true },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch");
    await expect(control).toBeDisabled();
    await expect(control).toBeChecked();
  },
};

export const WithMessages: Story = {
  args: { description: "Once a month", error: "We need an address first" },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch");
    await expect(control).toBeInvalid();
    await expect(control).toHaveAccessibleDescription("Once a month We need an address first");
  },
};

export const LabelsInTheTrack: Story = {
  args: { onLabel: "ON", offLabel: "OFF", size: "xl" },
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch", { name });
    await expect(canvas.getByText("OFF")).toBeVisible();
    await userEvent.click(control);
    await expect(canvas.getByText("ON")).toBeVisible();
    await expect(canvas.getByText("OFF")).not.toBeVisible();
  },
};

function Check() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="60%" height="60%">
      <path
        d="m5 13 4 4L19 7"
        fill="none"
        stroke="currentColor"
        stroke-width="4"
        data-testid="check"
      />
    </svg>
  );
}

export const IconInTheThumb: Story = {
  args: { defaultChecked: true, size: "lg" },
  render: (args) => <Switch {...args} thumbIcon={<Check />} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByTestId("check")).toBeVisible();
  },
};

export const DotInTheThumb: Story = {
  args: { withThumbIndicator: true, defaultChecked: true, size: "lg" },
  play: async ({ canvas }) => {
    const thumb = thumbOf(canvas.getByRole("switch"));
    await expect(getComputedStyle(thumb, "::before").content).toBe('""');
  },
};

export const NoDotInTheThumb: Story = {
  args: { withThumbIndicator: false, defaultChecked: true, size: "lg" },
  play: async ({ canvas }) => {
    const thumb = thumbOf(canvas.getByRole("switch"));
    await expect(getComputedStyle(thumb, "::before").content).toBe("none");
  },
};

export const LabelAtTheRight: Story = {
  args: { labelPosition: "right" },
  play: async ({ canvas }) => {
    const [control, label] = [canvas.getByRole("switch"), canvas.getByText(name)];
    await expect(label.getBoundingClientRect().left).toBeGreaterThan(
      control.getBoundingClientRect().left,
    );
  },
};

export const LabelAtTheLeft: Story = {
  args: { labelPosition: "left" },
  play: async ({ canvas }) => {
    const [control, label] = [canvas.getByRole("switch"), canvas.getByText(name)];
    await expect(label.getBoundingClientRect().left).toBeLessThan(
      control.getBoundingClientRect().left,
    );
  },
};

export const SettingsList: Story = {
  args: { labelPosition: "left", styles: { body: { "justify-content": "space-between" } } },
  render: (args) => (
    <Card withBorder w={320}>
      <Stack gap="sm">
        <Switch {...args} label="New orders" defaultChecked />
        <Divider />
        <Switch {...args} label="Sales news" />
        <Divider />
        <Switch {...args} label="Dark" />
      </Stack>
    </Card>
  ),
  play: async ({ canvas }) => {
    const rows = canvas.getAllByRole("switch");
    const ends = rows.map((control) => trackOf(control).getBoundingClientRect().right);
    await expect(ends).toEqual(rows.map((row) => row.getBoundingClientRect().right));
    await userEvent.click(canvas.getByText("Dark"));
    await expect(rows[2]).toBeChecked();
  },
};

export const Large: Story = {
  args: { size: "xl", radius: "xs", defaultChecked: true },
  play: async ({ canvas }) => {
    const { width, height } = trackOf(canvas.getByRole("switch")).getBoundingClientRect();
    await expect([width, height]).toEqual([72, 36]);
  },
};

export const Colours: Story = {
  args: { color: "yellow", defaultChecked: true, onLabel: "ON", size: "xl" },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("ON")).color).not.toBe("rgb(255, 255, 255)");
  },
};

const greenThatBothTextsMeet = "#1e865a";

export const AutoContrastOn: Story = {
  args: {
    color: greenThatBothTextsMeet,
    autoContrast: true,
    defaultChecked: true,
    onLabel: "ON",
    size: "xl",
  },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("ON")).color).not.toBe("rgb(255, 255, 255)");
  },
};

export const AutoContrastOff: Story = {
  args: { ...AutoContrastOn.args, autoContrast: false },
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByText("ON")).color).toBe("rgb(255, 255, 255)");
  },
};

export const Filled: Story = {
  args: { variant: "filled", defaultChecked: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("switch").closest("[data-variant]")).toHaveAttribute(
      "data-variant",
      "filled",
    );
  },
};

export const PropsOfTheRoot: Story = {
  args: { rootRef: fn(), wrapperProps: { title: "The root" } },
  play: async ({ args, canvas }) => {
    await expect(args.rootRef).toHaveBeenCalledWith(canvas.getByTitle("The root"));
  },
};

export const InAForm: Story = {
  args: {
    name: "newsletter",
    value: "monthly",
    defaultChecked: true,
    required: true,
    onLabel: "ON",
    offLabel: "OFF",
  },
  render: (args) => (
    <form data-testid="form">
      <Switch {...args} />
      <Button type="reset">Reset</Button>
    </form>
  ),
  play: async ({ canvas }) => {
    const control = canvas.getByRole("switch");
    const form = canvas.getByTestId<HTMLFormElement>("form");
    await expect(new FormData(form).get("newsletter")).toBe("monthly");
    await userEvent.click(control);
    await expect(form.checkValidity()).toBe(false);
    await expect(canvas.getByText("OFF")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Reset" }));
    await expect(control).toBeChecked();
    await expect(await canvas.findByText("ON")).toBeVisible();
  },
};
