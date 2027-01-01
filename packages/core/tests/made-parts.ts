import { join } from "node:path";
import { createComponent, renderToString } from "@solidjs/web";
import { expect } from "vite-plus/test";
import type * as Parts from "#/src/parts.ts";
import { dist, library } from "#/tests/built-library.ts";

const { createParts } = (await import(join(dist, "parts.js"))) as typeof Parts;

export type MadeParts = {
  readonly root: Readonly<Record<string, unknown>>;
  readonly part: (
    name: string,
    given?: () => object,
    isPressable?: (drawn: { readonly disabled?: unknown }) => boolean,
  ) => Readonly<Record<string, unknown>>;
};

export function partsWith(
  props: object,
  options: object | undefined,
  read: (parts: MadeParts) => void,
  theme: object = {},
) {
  const compiled = { root: { $$css: true }, input: { $$css: true }, label: { $$css: true } };
  let checked = false;
  const Probe = () => {
    const made: unknown = createParts("TextInput", compiled, props, options as undefined);
    read(made as MadeParts);
    checked = true;
    return undefined;
  };
  renderToString(() =>
    createComponent(library.OsechiProvider, {
      theme,
      get children() {
        return createComponent(Probe, {});
      },
    }),
  );
  expect(checked).toBe(true);
}
