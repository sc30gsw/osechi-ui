import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Stepper } = library;

const at = (active: number) => ({
  view: () => (
    <Stepper defaultActive={active}>
      <Stepper.Step label="Account" />
    </Stepper>
  ),
});

const icon = {
  drawn: ".osechi-StepperStep-stepIcon",
  pressable: "button",
  checksOnly: "look",
} as const;

export const stepperTouch: TouchCases = {
  "icon of a Stepper.Step that is inactive": { ...at(-1), ...icon },
  "icon of a Stepper.Step that is active": { ...at(0), ...icon },
  "icon of a Stepper.Step that is completed": { ...at(1), ...icon },
  "Stepper.Step that is inactive": { ...at(-1), checksOnly: "tap" },
  "Stepper.Step that is active": { ...at(0), checksOnly: "tap" },
  "Stepper.Step that is completed": { ...at(1), checksOnly: "tap" },
};
