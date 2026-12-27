import { Stepper, type StepperCompletedProps } from "@osechi/core";

export function Demo(props: StepperCompletedProps) {
  return (
    <Stepper defaultActive={2}>
      <Stepper.Step label="Account">Choose a name.</Stepper.Step>
      <Stepper.Step label="Address">Write your address.</Stepper.Step>
      <Stepper.Completed {...props}>All done.</Stepper.Completed>
    </Stepper>
  );
}
