import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { merged, tablesIn } from "#/spec/collected.ts";
import { library } from "#/tests/font-family.ts";
import { atRest } from "#/tests/moments.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Avatar, Card, Checkbox, Persona, Radio } = library;

beforeAll(linkLibraryStylesheets);

const cases = Object.entries(
  merged(
    tablesIn<TouchCases>(
      "packages/core/tests/touch-screen",
      "Touch",
      import.meta.glob<Readonly<Record<string, TouchCases>>>("./touch-screen/*.tsx", {
        eager: true,
      }),
    ),
  ),
);

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  host.style.padding = "40px";
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

async function expectAClickWhenHeldNearTheEdge(host: HTMLElement, pressable: string) {
  const pressed = host.querySelector<HTMLElement>(pressable);
  if (pressed === null) throw new Error(`Nothing matches ${pressable}.`);
  pressed.style.minWidth = "300px";
  pressed.dataset.pressedHere = "";
  let clicks = 0;
  pressed.addEventListener("click", () => {
    clicks += 1;
  });
  await atRest();
  await commands.holdNearTheEdge("[data-pressed-here]");
  await commands.releasePress();
  await expect.poll(() => clicks).toBe(1);
}

test.for(cases)(
  "a press held near the edge of a wide %s is a click",
  async ([, { view, pressable = "button" }]) => {
    await expectAClickWhenHeldNearTheEdge(mounted(view), pressable);
  },
);

const wholeRows = [
  ["round picture", () => <Avatar component="button" aria-label="Ada" />],
  ["person", () => <Persona component="button" name="Ada" />],
  ["card that ticks", () => <Checkbox.Card aria-label="Tea">Tea</Checkbox.Card>],
  ["card that chooses", () => <Radio.Card aria-label="Tea">Tea</Radio.Card>],
] as const;

test.for(wholeRows)("a press held near the edge of a wide %s is a click", async ([, view]) => {
  await expectAClickWhenHeldNearTheEdge(mounted(view), "button");
});

test("a press leaves a Card that the app has turned where it is", async () => {
  const host = mounted(() => (
    <Card component="button" w={300} style={{ transform: "rotate(-3deg)" }}>
      Tour
    </Card>
  ));
  const card = host.querySelector("button") as HTMLButtonElement;
  card.dataset.pressedHere = "";
  await atRest();
  const before = card.getBoundingClientRect().toJSON();
  await commands.holdNearTheEdge("[data-pressed-here]");
  await atRest();
  const during = card.getBoundingClientRect().toJSON();
  await commands.releasePress();

  expect(during).toEqual(before);
});

test("a press on a Card calls the handler of the app, and keeps the origin that the app gives", async () => {
  const seen: string[] = [];
  const host = mounted(() => (
    <Card
      component="button"
      onPointerDown={(event: PointerEvent) => seen.push(event.type)}
      style={{ "transform-origin": "10px 20px" }}
    >
      Tour
    </Card>
  ));
  const card = host.querySelector("button") as HTMLButtonElement;
  await commands.pressOn(".osechi-Card-root");
  await commands.releasePress();

  expect(seen).toEqual(["pointerdown"]);
  expect(getComputedStyle(card).transformOrigin).toBe("10px 20px");
});
