import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { schemes } from "#/spec/look/reference.ts";
import { palettes } from "#/src/color-table.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { contrast, painted } from "../../../tests/support/painted-contrast.ts";

const { HoldConfirm } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

const variants = [
  "default",
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
] as const;

const writtenColours = [
  "#1e3a8a",
  "#800000",
  "#343a40",
  "#14532d",
  "#444",
  "#1e40af",
  "#870f0f",
  "#0fd2ff",
  "#ffd43b",
] as const;

test.each(
  [...palettes, ...writtenColours].flatMap((palette) =>
    schemes.flatMap((scheme) =>
      (["body", "surface"] as const).map((ground) => [palette, scheme, ground] as const),
    ),
  ),
)(
  "while a %s button is held in the %s scheme on the %s, its fill stands out and the label reads on both sides of its edge",
  (palette, scheme, ground) => {
    const host = document.createElement("div");
    host.dataset["osechiColorScheme"] = scheme;
    host.style.backgroundColor = `var(--osechi-color-${ground})`;
    document.body.append(host);
    const dispose = render(
      () => (
        <For each={variants}>
          {(variant) => (
            <HoldConfirm
              color={palette}
              data-holding=""
              hint="Hold"
              variant={variant}
              onConfirm={() => undefined}
            >
              {variant}
            </HoldConfirm>
          )}
        </For>
      ),
      host,
    );
    onTestFinished(() => {
      dispose();
      host.remove();
    });
    flush();
    const page = getComputedStyle(host).backgroundColor;
    const buttons = [...host.querySelectorAll("button")];

    expect(buttons).toHaveLength(variants.length);
    for (const [index, button] of buttons.entries()) {
      const variant = variants[index];
      const { backgroundColor, color } = getComputedStyle(button);
      const { backgroundColor: under, backgroundImage } = getComputedStyle(button, "::before");
      const over = /^linear-gradient\((.+), \1\)$/.exec(backgroundImage)?.[1] ?? "transparent";
      const probe = button.appendChild(document.createElement("i"));
      probe.style.backgroundColor = "var(--osechic-variant-hover)";
      const hovered = getComputedStyle(probe).backgroundColor;
      const text = painted(color);
      for (const [state, ground, edge] of [
        ["at rest", backgroundColor, 1.5],
        ["hovered", hovered, 1.2],
      ] as const) {
        const empty = painted(page, ground);
        const full = painted(page, ground, under, over);
        const where = `${variant} ${state}`;
        if (variant !== "filled") {
          expect.soft(contrast(text, empty), `${where}: empty part`).toBeGreaterThanOrEqual(4.5);
        }
        expect.soft(contrast(text, full), `${where}: full part`).toBeGreaterThanOrEqual(4.5);
        expect.soft(contrast(empty, full), `${where}: edge`).toBeGreaterThanOrEqual(edge);
      }
    }
  },
);
