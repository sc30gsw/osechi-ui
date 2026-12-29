import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Button } = library;

export const buttonTouch: TouchCases = {
  "filled Button": { view: () => <Button>Save</Button> },
  "default Button": { view: () => <Button variant="default">Save</Button> },
  "transparent Button": { view: () => <Button variant="transparent">Save</Button> },
};
