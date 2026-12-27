import { Stepper, type StepperProps } from "@osechi/core";

export function Demo(props: StepperProps) {
  return (
    <Stepper {...props}>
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
  );
}
