import {
  Button,
  createTheme,
  getContrastColor,
  getThemeColor,
  OsechiProvider,
  virtualColor,
} from "@osechi/core";
import { createMemo, createSignal, For } from "solid-js";
import {
  themeColoursHeading,
  themeColoursId,
  themeColoursNames,
  themeColoursSamples,
  themeColoursScope,
  themeColoursSection,
  themeColoursValues,
} from "#/src/sections/theme-colours-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const { accent, action, black, otherAccent, sunset, white } = themeColoursValues;

export function ThemeColoursSection() {
  const [autoContrast, setAutoContrast] = createSignal(true);
  const [givesOther, setGivesOther] = createSignal(false);
  const accentNow = () => (givesOther() ? otherAccent : accent);
  const theme = createMemo(() =>
    createTheme({
      colors: { sunset, accent: virtualColor(accentNow()), action: virtualColor(action) },
      white,
      black,
      autoContrast: autoContrast(),
    }),
  );
  return (
    <section id={themeColoursId} aria-label={themeColoursSection}>
      <h2>
        <a href={themeColoursHeading.href}>{themeColoursHeading.link}</a>
      </h2>
      <Button
        aria-pressed={autoContrast() ? "false" : "true"}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setAutoContrast((current) => !current)}
      >
        {themeColoursNames.autoContrast}
      </Button>{" "}
      <Button
        aria-pressed={givesOther() ? "true" : "false"}
        onClick={() => setGivesOther((current) => !current)}
      >
        {themeColoursNames.otherAccent}
      </Button>
      <OsechiProvider theme={theme()} cssVariablesSelector={`#${themeColoursScope}`}>
        <div id={themeColoursScope}>
          <ul>
            <For each={Object.values(themeColoursSamples)}>
              {(color) => (
                <li>
                  <Button color={color}>{themeColoursNames.paint(color)}</Button>{" "}
                  <output aria-label={themeColoursNames.themeColor(color)}>
                    {getThemeColor(color, theme())}
                  </output>{" "}
                  <output aria-label={themeColoursNames.contrastColor(color)}>
                    {getContrastColor({ color, theme: theme() })}
                  </output>
                </li>
              )}
            </For>
          </ul>
          <For each={["light", "dark"] as const}>
            {(scheme) => (
              <div
                role="group"
                aria-label={themeColoursNames.island(scheme)}
                data-osechi-color-scheme={scheme}
              >
                <Button color={themeColoursSamples.virtual}>
                  {themeColoursNames.accentIn(scheme)}
                </Button>{" "}
                <Button color={themeColoursSamples.layered}>
                  {themeColoursNames.actionIn(scheme)}
                </Button>{" "}
                <Button color={`${themeColoursSamples.layered}.3`}>
                  {themeColoursNames.actionShadeIn(scheme)}
                </Button>{" "}
                <Button color={accentNow()[scheme]}>{themeColoursNames.paletteIn(scheme)}</Button>
              </div>
            )}
          </For>
        </div>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeColoursSection, 170);
