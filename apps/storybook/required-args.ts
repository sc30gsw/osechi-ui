import { givenOf } from "@osechi/configurator";
import { merge } from "solid-js";
import type { Decorator } from "storybook-solidjs-vite";
import { requiredPropsOf } from "virtual:story-controls";

export type BlankArgsParameters = { readonly takesBlankArgs: true };

export const takesBlankArgs: BlankArgsParameters = { takesBlankArgs: true };

export const keepRequiredArgs: Decorator = (Story, context) => {
  if (context.parameters.takesBlankArgs === true) return Story();
  const { args, component, initialArgs } = context;
  const kept = requiredPropsOf(component).filter((name) => Object.hasOwn(initialArgs, name));
  if (kept.length === 0) return Story();
  const filled = Object.defineProperties(
    {},
    Object.fromEntries(
      kept.map((name) => [
        name,
        { enumerable: true, get: () => givenOf({ name, required: true }, initialArgs, args) },
      ]),
    ),
  );
  return Story({ args: merge(args, filled) });
};
