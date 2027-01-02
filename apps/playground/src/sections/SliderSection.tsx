import { Input, Slider } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  firstWater,
  gramsOf,
  sliderNames,
  sliderSectionId,
  waterMarks,
} from "#/src/sections/slider-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [sliderNames.thin, "restrictToMarks", "inverted", "disabled"] as const;
const grams = (weight: number) => `${weight} g`;
const litres = (amount: number) => `${amount} L`;

export function SliderSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [water, setWater] = createSignal(firstWater);
  const [told, setTold] = createSignal("");
  const [ordered, setOrdered] = createSignal("");
  return (
    <section id={sliderSectionId} aria-label="Slider">
      <h2>Slider</h2>
      <div style={{ "max-width": "24rem", padding: "2.5rem 1rem 2rem" }}>
        <Slider
          ref={refOf("Slider")}
          thumbLabel={sliderNames.water}
          thumbValueText={(degrees) => `${degrees} degrees`}
          label={(degrees) => `${degrees} °C`}
          domain={[50, 100]}
          min={60}
          max={98}
          step={5}
          marks={waterMarks}
          value={water()}
          onChange={(degrees) => setWater(degrees)}
          onChangeEnd={(degrees) => setTold(`Chosen: ${degrees} °C`)}
          look={has(sliderNames.thin) ? "thin" : "thick"}
          restrictToMarks={has("restrictToMarks")}
          inverted={has("inverted")}
          disabled={has("disabled")}
        />
      </div>
      <output aria-label={sliderNames.told}>{told()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <div style={{ "max-width": "24rem", padding: "2.5rem 1rem 2rem" }}>
        <Slider
          thumbLabel={sliderNames.taste}
          min={-5}
          max={5}
          startPointValue={0}
          defaultValue={3}
          marks={[{ value: -5, label: "Sweet" }, { value: 0 }, { value: 5, label: "Bitter" }]}
          color="green"
          variant="white"
          size="sm"
          step={0.5}
          largeStep={2}
          precision={1}
          radius="sm"
          thumbSize="1.25rem"
          showLabelOnHover={false}
          labelTransitionProps={{ transition: "pop", duration: 150 }}
        />
      </div>
      <Slider
        orientation="vertical"
        thumbLabel={sliderNames.strength}
        defaultValue={40}
        variant="filled"
        size="xl"
        autoContrast
        thumbChildren="♨"
        thumbProps={{ title: "Drag it, or press an arrow key" }}
        labelAlwaysOn
      />
      <div style={{ "max-width": "24rem", padding: "2.5rem 1rem 2rem" }}>
        <Slider
          thumbLabel={sliderNames.pot}
          min={0.5}
          max={3.4}
          precision={0}
          defaultValue={2}
          marks={[
            { value: 0.5, label: "0.5 L" },
            { value: 3.4, label: "3.4 L" },
          ]}
          label={litres}
          thumbValueText={litres}
          labelAlwaysOn
        />
      </div>
      <form
        style={{ "max-width": "24rem", padding: "1rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          const { tin } = Object.fromEntries(new FormData(event.currentTarget));
          setOrdered(`Ordered: ${JSON.stringify({ tin })}`);
        }}
      >
        <Input.Wrapper label={sliderNames.tin} description="Twice the tea at each step">
          <Slider
            name="tin"
            hiddenInputProps={{ "data-unit": "power" }}
            max={4}
            defaultValue={1}
            scale={gramsOf}
            label={grams}
            thumbValueText={grams}
          />
        </Input.Wrapper>
        <button type="submit">{sliderNames.order}</button>{" "}
        <output aria-label={sliderNames.ordered}>{ordered()}</output>
      </form>
    </section>
  );
}

placeOnPage(SliderSection, 505);
