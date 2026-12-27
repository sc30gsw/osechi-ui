import type * as Library from "#/packages/core/src/index.ts";

export const stepperDefaults = {
  Stepper: {
    allowNextStepsSelect: "true",
    iconPosition: '"left"',
    keepMounted: "false",
    labelPosition: '"right"',
    orientation: '"horizontal"',
    wrap: "true",
  },
  StepperStep: { withIcon: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
