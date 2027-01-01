import { Input, RangeSlider } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  firstPrices,
  rangeSliderNames,
  rangeSliderSectionId,
  slots,
} from "#/src/sections/range-slider-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [rangeSliderNames.thin, "pushOnOverlap", "inverted", "disabled"] as const;
const yen = (hundreds: number) => `¥${hundreds * 100}`;
const wide = { "max-width": "24rem", padding: "2.5rem 1rem 2rem" };

export function RangeSliderSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>(["pushOnOverlap"]);
  const [prices, setPrices] = createSignal<readonly [number, number]>(firstPrices);
  const [told, setTold] = createSignal("");
  const [searched, setSearched] = createSignal("");
  return (
    <section id={rangeSliderSectionId} aria-label="RangeSlider">
      <h2>RangeSlider</h2>
      <div style={wide}>
        <RangeSlider
          ref={refOf("RangeSlider")}
          thumbFromLabel={rangeSliderNames.cheapest}
          thumbToLabel={rangeSliderNames.dearest}
          label={yen}
          thumbValueText={yen}
          domain={[0, 200]}
          min={10}
          max={200}
          step={5}
          largeStep={20}
          minRange={20}
          maxRange={120}
          value={prices()}
          onChange={(pair) => setPrices(pair)}
          onChangeEnd={([from, to]) => setTold(`Chosen: ${yen(from)} to ${yen(to)}`)}
          look={has(rangeSliderNames.thin) ? "thin" : "thick"}
          pushOnOverlap={has("pushOnOverlap")}
          inverted={has("inverted")}
          disabled={has("disabled")}
        />
      </div>
      <output aria-label={rangeSliderNames.told}>{told()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <div style={wide}>
        <RangeSlider
          thumbFromLabel={rangeSliderNames.opens}
          thumbToLabel={rangeSliderNames.closes}
          min={9}
          max={18}
          defaultValue={[9, 12]}
          marks={slots}
          restrictToMarks
          color="green"
          variant="white"
          size="sm"
          radius="sm"
          thumbSize="1.25rem"
          precision={0}
          showLabelOnHover={false}
          labelTransitionProps={{ transition: "pop", duration: 150 }}
        />
      </div>
      <RangeSlider
        orientation="vertical"
        thumbLabel={rangeSliderNames.floors}
        max={20}
        minRange={2}
        defaultValue={[4, 14]}
        variant="filled"
        size="xl"
        autoContrast
        thumbChildren={["▼", "▲"]}
        thumbProps={(index) => ({ title: index === 0 ? "The lowest floor" : "The highest floor" })}
        labelAlwaysOn
      />
      <form
        style={{ "max-width": "24rem", padding: "1rem" }}
        onSubmit={(event) => {
          event.preventDefault();
          const { rooms_from, rooms_to } = Object.fromEntries(new FormData(event.currentTarget));
          setSearched(`Searched: ${JSON.stringify({ rooms_from, rooms_to })}`);
        }}
      >
        <Input.Wrapper label={rangeSliderNames.rooms} description="Each is about 20 square metres">
          <RangeSlider
            name="rooms"
            hiddenInputProps={{ "data-unit": "rooms" }}
            min={1}
            max={6}
            minRange={0}
            defaultValue={[2, 2]}
            scale={(rooms) => rooms * 20}
            label={(metres) => `${metres} m²`}
          />
        </Input.Wrapper>
        <button type="submit">{rangeSliderNames.search}</button>{" "}
        <output aria-label={rangeSliderNames.searched}>{searched()}</output>
      </form>
    </section>
  );
}

placeOnPage(RangeSliderSection, 505.5);
