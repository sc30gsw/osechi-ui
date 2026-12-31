import type { LintSettings } from "#/scripts/lint/settings.ts";
import { kernelModules } from "#/scripts/formal-verification.ts";

const kernelStaysPure =
  "A formal kernel answers only from its arguments, as its TLA+ model does. Pass in what it reads, a time as a number.";
const globalsNoKernelReads = ["Date", "globalThis"].map((name) => ({
  name,
  message: kernelStaysPure,
}));
const randomnessNoKernelReads = { object: "Math", property: "random", message: kernelStaysPure };

export const settings: LintSettings = {
  overrides: [
    {
      files: [...kernelModules],
      rules: {
        "no-undef": "error",
        "no-restricted-globals": ["error", ...globalsNoKernelReads],
        "no-restricted-properties": ["error", randomnessNoKernelReads],
      },
    },
  ],
};
