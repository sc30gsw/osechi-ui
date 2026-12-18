import { alpha, darken, isLightColor, lighten, luminance, TextInput, toRgba } from "@osechi/core";
import { createSignal } from "solid-js";
import {
  colourFunctionsHeading,
  colourFunctionsId,
  colourFunctionsNames,
  colourFunctionsSection,
} from "#/src/sections/colour-functions-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ColourFunctionsSection() {
  const [colour, setColour] = createSignal("");
  const reading = () => {
    const { r, g, b, a } = toRgba(colour());
    return `${r}, ${g}, ${b}, ${a}`;
  };
  return (
    <section id={colourFunctionsId} aria-label={colourFunctionsSection}>
      <h2>
        <a href={colourFunctionsHeading.href}>{colourFunctionsHeading.link}</a>
      </h2>
      <TextInput
        aria-label={colourFunctionsNames.input}
        value={colour()}
        onInput={(event) => setColour(event.currentTarget.value)}
      />
      <ul>
        <li>
          {colourFunctionsNames.rgba}:{" "}
          <output aria-label={colourFunctionsNames.rgba}>{reading()}</output>
        </li>
        <li>
          {colourFunctionsNames.darken}:{" "}
          <output aria-label={colourFunctionsNames.darken}>{darken(colour(), 0.2)}</output>
        </li>
        <li>
          {colourFunctionsNames.lighten}:{" "}
          <output aria-label={colourFunctionsNames.lighten}>{lighten(colour(), 0.2)}</output>
        </li>
        <li>
          {colourFunctionsNames.alpha}:{" "}
          <output aria-label={colourFunctionsNames.alpha}>{alpha(colour(), 0.5)}</output>
        </li>
        <li>
          {colourFunctionsNames.luminance}:{" "}
          <output aria-label={colourFunctionsNames.luminance}>
            {luminance(colour()).toFixed(2)}
          </output>
        </li>
        <li>
          {colourFunctionsNames.light}:{" "}
          <output aria-label={colourFunctionsNames.light}>{String(isLightColor(colour()))}</output>
        </li>
      </ul>
    </section>
  );
}

placeOnPage(ColourFunctionsSection, 160);
