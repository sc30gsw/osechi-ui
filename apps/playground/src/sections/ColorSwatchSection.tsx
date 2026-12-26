import { Checkbox, ColorSwatch, Group } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const colors = [
  { name: "Red", rgb: "220 38 38" },
  { name: "Green", rgb: "22 101 52" },
  { name: "Blue", rgb: "29 78 216" },
] as const;

export function ColorSwatchSection() {
  const [chosen, setChosen] = createSignal<(typeof colors)[number]>(colors[0]);
  const [seeThrough, setSeeThrough] = createSignal(false);
  const painted = (rgb: string) => `rgb(${rgb} / ${seeThrough() ? 0.4 : 1})`;
  return (
    <section id="color-swatch" aria-label="ColorSwatch">
      <h2>ColorSwatch</h2>
      <Group>
        <ColorSwatch
          ref={refOf("ColorSwatch")}
          color={painted(chosen().rgb)}
          size={64}
          radius="md"
          role="img"
          aria-label={`Your label: ${chosen().name}`}
        />
        <Group role="group" aria-label="Colour of the label">
          {colors.map((each) => (
            <ColorSwatch
              component="button"
              type="button"
              color={painted(each.rgb)}
              aria-label={each.name}
              aria-pressed={chosen() === each ? "true" : "false"}
              onClick={() => setChosen(each)}
            />
          ))}
        </Group>
      </Group>
      <Checkbox
        label="See-through"
        checked={seeThrough()}
        onChange={(event) => setSeeThrough(event.currentTarget.checked)}
      />
    </section>
  );
}

placeOnPage(ColorSwatchSection, 506);
