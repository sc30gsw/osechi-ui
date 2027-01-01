import { Button, createStepper, Stepper, type StepperCompletedProps } from "@osechi/core";
import { argTypesOf } from "virtual:story-controls";
import { expect } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";

const meta = {
  component: Stepper.Completed,
  argTypes: argTypesOf(Stepper.Completed),
  args: { children: "All done." },
  render: (args: StepperCompletedProps) => (
    <Stepper defaultActive={2}>
      <Stepper.Step label="Account">Choose a name.</Stepper.Step>
      <Stepper.Step label="Address">Write your address.</Stepper.Step>
      <Stepper.Completed {...args} />
    </Stepper>
  ),
} satisfies ComponentMeta<typeof Stepper.Completed>;

export default meta;

type Story = ComponentStory<typeof meta>;

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  render: (args: StepperCompletedProps) => {
    const steps = createStepper({ defaultActive: 2 });
    return (
      <>
        <Stepper controller={steps}>
          <Stepper.Step label="Account">Choose a name.</Stepper.Step>
          <Stepper.Step label="Address">Write your address.</Stepper.Step>
          <Stepper.Completed {...args} />
        </Stepper>
        <Button onClick={steps.complete}>Finish</Button>
      </>
    );
  },
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByText("All done.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Address/ }));
    await expect(await canvas.findByText("Write your address.")).toBeVisible();
    await expect(canvas.queryByText("All done.")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Finish" }));
    await expect(await canvas.findByText("All done.")).toBeVisible();
  },
};
