import { createComponent, render } from "@solidjs/web";
import { type Component, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { components } from "#/tests/fixtures.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";

const library = await builtLibraries<LibraryExports>();

const controls = components.filter(([, { controlPart }]) => controlPart === "input");

test.each(controls)(
  "%s calls its ref once, with its form control",
  (name, { props, carrier, carrierProps }) => {
    const built = (component: string): Component<Record<string, unknown>> =>
      Reflect.get(library, component);
    const given: Element[] = [];
    const host = document.createElement("div");
    document.body.append(host);
    const control = () =>
      createComponent(built(name), { ...props, ref: (element: Element) => given.push(element) });
    const dispose = render(
      () =>
        carrier === undefined
          ? control()
          : createComponent(built(carrier), {
              ...carrierProps,
              get children() {
                return control();
              },
            }),
      host,
    );
    flush();
    expect(given).toEqual([host.querySelector("input, select, textarea")]);
    dispose();
    host.remove();
  },
);
