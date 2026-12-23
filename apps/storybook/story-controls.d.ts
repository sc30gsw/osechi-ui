declare module "virtual:story-controls" {
  import type { Meta } from "storybook-solidjs-vite";
  import type { PropSpec, Token } from "../configurator/src/spec.ts";

  const generatedFor: unique symbol;

  export type GeneratedControls<C> = NonNullable<Meta<C>["argTypes"]> & {
    readonly [generatedFor]: C;
  };

  export function argTypesOf<C>(component: C): GeneratedControls<C>;

  export const exportedComponents: Readonly<Record<string, unknown>>;

  export const configuredComponents: readonly string[];

  export function exportNameOf<C>(component: C): string;

  export function packageNameOf<C>(component: C): string;

  export function specOf<C>(component: C): readonly PropSpec[];

  export function requiredPropsOf(component: unknown): readonly string[];

  export function sceneOf<C>(
    component: C,
  ): { readonly before: readonly Token[]; readonly after: readonly Token[] } | undefined;
}
