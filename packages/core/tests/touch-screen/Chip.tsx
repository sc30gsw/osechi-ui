import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Chip } = library;

const drawn = { drawn: "label", pressable: "input", checksOnly: "look" } as const;

export const chipTouch: TouchCases = {
  "Chip that is off": { view: () => <Chip>Tea</Chip>, ...drawn },
  "Chip that is on": { view: () => <Chip defaultChecked>Tea</Chip>, ...drawn },
  "Chip with an outline": { view: () => <Chip variant="outline">Tea</Chip>, ...drawn },
};
