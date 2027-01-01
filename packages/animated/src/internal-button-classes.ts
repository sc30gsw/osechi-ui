import { Button } from "@osechi/core";

const { loader: _loader, ...drawn } = Button.classes;

export const buttonClassesWithoutLoader = drawn;
