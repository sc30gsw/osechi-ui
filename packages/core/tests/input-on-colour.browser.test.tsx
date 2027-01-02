import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { colorSchemeAttribute } from "#/src/color-schemes.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const library = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const minimum = 4.5;

function painted(layers: readonly string[]): readonly number[] {
  const context = Object.assign(document.createElement("canvas"), {
    height: 1,
    width: 1,
  }).getContext("2d") as CanvasRenderingContext2D;
  for (const layer of layers) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
}

function luminance(pixel: readonly number[]): number {
  const [red = 0, green = 0, blue = 0] = pixel.map((each) => {
    const share = each / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: readonly number[], other: readonly number[]): number {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

const cases = (["light", "dark"] as const).flatMap((scheme) =>
  [
    ...(["default", "filled"] as const).flatMap((variant) =>
      ["black", "white"].flatMap((behind) =>
        ["0%", "100%"].map((grey) => ({ behind, grey, over: "transparent", variant })),
      ),
    ),
    ...["body", "surface"].flatMap((behind) =>
      ["transparent", "var(--osechi-color-fill)"].map((over) => ({
        behind: `var(--osechi-color-${behind})`,
        grey: "0%",
        over,
        variant: "filled" as const,
      })),
    ),
  ].map((each) => ({ ...each, scheme })),
);

test.for(cases)(
  "a field on a surface, $variant on $over over $behind with a grey part of $grey, keeps its text and its placeholder readable, at rest and under the mouse, in the $scheme scheme",
  async ({ behind, grey, over, scheme, variant }) => {
    const host = document.createElement("div");
    host.setAttribute(colorSchemeAttribute, scheme);
    host.style.cssText = `background: ${behind}; padding: 40px; --osechi-input-fill: 50%; --osechi-input-grey-ground: ${grey}`;
    const ground = document.createElement("div");
    ground.style.background = over;
    host.append(ground);
    document.body.append(host);
    const dispose = render(
      () =>
        createComponent(library.Input, {
          "aria-label": "Email",
          placeholder: "you@site",
          rightSection: createComponent(library.Input.Placeholder, { children: "optional" }),
          variant,
        }),
      ground,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    field.style.transition = "none";
    const optional = host.querySelector("span") as HTMLElement;
    const layers = () => {
      return [host, ground, field].map((each) => getComputedStyle(each).backgroundColor);
    };
    const readable = (state: string) => {
      const under = layers();
      for (const [name, { color }] of [
        ["text", getComputedStyle(field)],
        ["placeholder", getComputedStyle(field, "::placeholder")],
        ["Input.Placeholder", getComputedStyle(optional)],
      ] as const) {
        expect(
          contrast(painted([...under, color]), painted(under)),
          `the ${name} ${state}`,
        ).toBeGreaterThanOrEqual(minimum);
      }
      return painted(under);
    };

    const atRest = readable("at rest");
    await userEvent.hover(field);
    expect(readable("under the mouse")).not.toEqual(atRest);

    await userEvent.unhover(field);
    dispose();
    host.remove();
  },
);

test("a field at rest has the background that the surface token gives, in the token's own notation", () => {
  const host = document.createElement("div");
  host.style.backgroundColor = "var(--osechi-color-surface)";
  document.body.append(host);
  const dispose = render(() => createComponent(library.Input, { "aria-label": "Email" }), host);
  flush();
  const field = host.querySelector("input") as HTMLInputElement;

  expect(getComputedStyle(field).backgroundColor).toBe(getComputedStyle(host).backgroundColor);

  dispose();
  host.remove();
});
