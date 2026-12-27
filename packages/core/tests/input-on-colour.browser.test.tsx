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
const oneColour = /(?:rgba?|oklab|oklch|color)\([^()]*\)/g;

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
    { behind: "black", variant: "default" as const },
    { behind: "white", variant: "default" as const },
    { behind: "var(--osechi-color-body)", variant: "filled" as const },
  ].map((each) => ({ ...each, scheme })),
);

test.for(cases)(
  "a grey field, $variant on $behind, keeps its text and its placeholder readable, at rest and under the mouse, in the $scheme scheme",
  async ({ behind, scheme, variant }) => {
    const host = document.createElement("div");
    host.setAttribute(colorSchemeAttribute, scheme);
    host.style.cssText = `background: ${behind}; padding: 40px; --osechi-field-fill: 100%; --osechi-field-shadow: none`;
    document.body.append(host);
    const dispose = render(
      () =>
        createComponent(library.Input, { "aria-label": "Email", placeholder: "you@site", variant }),
      host,
    );
    flush();
    const field = host.querySelector("input") as HTMLInputElement;
    field.style.transition = "none";
    const ground = () => {
      const { backgroundColor, backgroundImage } = getComputedStyle(field);
      return [
        getComputedStyle(host).backgroundColor,
        backgroundColor,
        ...(backgroundImage.match(oneColour)?.slice(0, 1) ?? []),
      ];
    };
    const readable = (state: string) => {
      const under = ground();
      for (const [name, pseudo] of [
        ["text", undefined],
        ["placeholder", "::placeholder"],
      ] as const) {
        const { color } = getComputedStyle(field, pseudo);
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
