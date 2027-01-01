import { generateColorFormats } from "@osechi/colors-generator";
import {
  Button,
  Checkbox,
  ColorSwatch,
  createTheme,
  Group,
  OsechiProvider,
  Stack,
  TextInput,
} from "@osechi/core";
import { createMemo, createSignal, For } from "solid-js";
import {
  colorsGeneratorHeading,
  colorsGeneratorId,
  colorsGeneratorNames,
  colorsGeneratorScope,
  colorsGeneratorSection,
} from "#/src/sections/colors-generator-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const green = "#22c55e";
const sixDigits = /^#[\da-f]{6}$/i;

export function ColorsGeneratorSection() {
  const [typed, setTyped] = createSignal(green);
  const [auto, setAuto] = createSignal(false);
  const [turned, setTurned] = createSignal(false);
  const brand = createMemo<string>((last = green) => (sixDigits.test(typed()) ? typed() : last));
  const generated = createMemo(() =>
    generateColorFormats(brand(), { baseShade: auto() ? "auto" : 6, hueShift: turned() ? 60 : 0 }),
  );
  const theme = createMemo(() => createTheme({ colors: { brand: generated().colors } }));
  return (
    <section id={colorsGeneratorId} aria-label={colorsGeneratorSection}>
      <h2>
        <a href={colorsGeneratorHeading.href}>{colorsGeneratorHeading.link}</a>
      </h2>
      <OsechiProvider theme={theme()} cssVariablesSelector={`#${colorsGeneratorScope}`}>
        <Stack id={colorsGeneratorScope}>
          <TextInput
            label={colorsGeneratorNames.input}
            description="Six digits after #, such as #e11d48"
            value={typed()}
            onInput={(event) => setTyped(event.currentTarget.value)}
          />
          <Checkbox
            label={colorsGeneratorNames.auto}
            checked={auto()}
            onChange={(event) => setAuto(event.currentTarget.checked)}
          />
          <Checkbox
            label={colorsGeneratorNames.turn}
            checked={turned()}
            onChange={(event) => setTurned(event.currentTarget.checked)}
          />
          <Group role="group" aria-label={colorsGeneratorNames.shades} gap="xs">
            <For each={generated().colors}>{(color) => <ColorSwatch color={color} />}</For>
          </Group>
          <Group>
            <Button color="brand">{colorsGeneratorNames.button}</Button>
            <Button color="brand" variant="light">
              {colorsGeneratorNames.light}
            </Button>
          </Group>
          <p>
            {colorsGeneratorNames.base}:{" "}
            <output aria-label={colorsGeneratorNames.base}>{generated().baseColorIndex}</output>
          </p>
          <p>
            {colorsGeneratorNames.hex}:{" "}
            <output aria-label={colorsGeneratorNames.hex}>
              {generated().formats.hex.join(" ")}
            </output>
          </p>
        </Stack>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ColorsGeneratorSection, 175);
