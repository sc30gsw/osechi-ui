import { Stepper, type StepperStepProps } from "@osechi/core";

export function Demo(props: StepperStepProps) {
  return (
    <Stepper defaultActive={1}>
      <Stepper.Step label="Account">Choose a name.</Stepper.Step>
      <Stepper.Step {...props}>Write your address.</Stepper.Step>
      <Stepper.Step label="Payment">Write the number of your card.</Stepper.Step>
    </Stepper>
  );
}
