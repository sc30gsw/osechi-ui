import { stableClass } from "#/packages/core/src/stable-class.ts";
import { type PartContrast } from "#/tests/support/contrast-parts.ts";

export const sendButtonContrast: PartContrast = {
  labels: [stableClass("SendButton", "message")],
  drawnOverAPart: ['[data-outcome="done"]', '[data-outcome="failed"]'].map((shownIn) => ({
    component: "SendButton",
    name: "icon",
    part: "icon",
    shownIn,
  })),
};
