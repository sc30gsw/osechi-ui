import { Button } from "@osechi/core";

const { loader: _loader, ...drawn } = Button.classes;

/** The stable classes of the parts of `Button` that a button with its own loader still draws. */
export const buttonClasses = drawn;
