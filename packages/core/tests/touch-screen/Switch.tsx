import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Switch } = library;

const track = { drawn: ".osechi-Switch-track", pressable: "input", checksOnly: "look" } as const;

export const switchTouch: TouchCases = {
  "Switch that is off": { view: () => <Switch label="Wi-Fi" />, ...track },
  "Switch that is on": { view: () => <Switch label="Wi-Fi" defaultChecked />, ...track },
};
