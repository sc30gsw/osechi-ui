import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Pill } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const shown = {
  default: { rest: "--osechi-color-default", hovered: "--osechi-color-default-hover" },
  contrast: { rest: "--osechi-color-surface", hovered: "--osechi-color-surface-tertiary" },
} as const;

function shownPill(props: Library.PillProps) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.padding = "40px";
  const dispose = render(
    () => (
      <Pill withRemoveButton style={{ transition: "none" }} {...props}>
        {props.children ?? "Seaweed"}
      </Pill>
    ),
    host,
  );
  onTestFinished(async () => {
    await userEvent.unhover(host);
    dispose();
    host.remove();
  });
  flush();
  const pill = host.querySelector(".osechi-Pill-root");
  const button = host.querySelector("button");
  if (pill === null || button === null) throw new Error("no Pill with a remove button");
  const colourOf = (token: string) => {
    const probe = host.appendChild(document.createElement("i"));
    probe.style.backgroundColor = `var(${token})`;
    const colour = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return colour;
  };
  return { pill, button, colourOf, background: () => getComputedStyle(pill).backgroundColor };
}

test.for(["default", "contrast"] as const)(
  "a %s Pill takes its hover colour while the pointer is on its remove button, and not while it is on the text",
  async (variant) => {
    const { pill, button, colourOf, background } = shownPill({ variant });
    const { rest, hovered } = shown[variant];
    const label = pill.querySelector(".osechi-Pill-label");
    if (label === null) throw new Error("no label");
    expect(colourOf(hovered)).not.toBe(colourOf(rest));

    await page.elementLocator(label).hover();
    expect(background()).toBe(colourOf(rest));

    await page.elementLocator(button).hover();
    expect(background()).toBe(colourOf(hovered));
  },
);

test("a Pill whose remove button cannot be pressed keeps its colour under the pointer", async () => {
  const { pill, colourOf, background } = shownPill({ removeButtonProps: { disabled: true } });

  await page.elementLocator(pill).hover();

  expect(background()).toBe(colourOf("--osechi-color-default"));
});

test("a Pill keeps its colour while the pointer is on a button inside its text", async () => {
  const { pill, colourOf, background } = shownPill({ children: <button>Seaweed</button> });
  const inTheText = pill.querySelector(".osechi-Pill-label button");
  if (inTheText === null) throw new Error("no button in the label");

  await page.elementLocator(inTheText).hover();

  expect(background()).toBe(colourOf("--osechi-color-default"));
});
