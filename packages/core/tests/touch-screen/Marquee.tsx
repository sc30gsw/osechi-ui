import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Marquee } = library;

export const marqueeTouch: TouchCases = {
  "Marquee that a finger stops": {
    checksOnly: "look",
    drawn: ".osechi-Marquee-content",
    pressable: ".osechi-Marquee-root",
    view: () => <Marquee pauseOnHover>Tea</Marquee>,
  },
};
