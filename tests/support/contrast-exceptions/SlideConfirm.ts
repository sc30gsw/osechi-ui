import { type PartContrast } from "#/tests/support/contrast-parts.ts";

export const slideConfirmContrast: PartContrast = {
  drawnOverAPart: [
    "default",
    '[data-variant="filled"]',
    '[data-variant="gradient"]',
    '[data-status="done"]',
    '[data-status="failed"]',
  ].map((shownIn) => ({ component: "SlideConfirm", name: "handle", part: "handle", shownIn })),
};
