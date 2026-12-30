import { stableClass } from "#/packages/core/src/stable-class.ts";
import { type PartContrast } from "#/tests/support/contrast-parts.ts";

const whenOn = ":has(> * > :checked)";

export const switchContrast: PartContrast = {
  labels: [stableClass("Switch", "trackLabel")],
  drawnOverAPart: [
    { component: "Switch", name: "thumb", part: "thumb", shownIn: "default" },
    { component: "Switch", name: "thumb", part: "thumb", shownIn: whenOn },
    { component: "Switch", name: "trackLabel", part: "track", shownIn: "default", isText: true },
    { component: "Switch", name: "trackLabel", part: "track", shownIn: whenOn, isText: true },
  ],
};
