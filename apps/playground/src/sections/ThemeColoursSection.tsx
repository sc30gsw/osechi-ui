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

const { accent, black, sunset, white } = themeColoursValues;

export function ThemeColoursSection() {
  const [autoContrast, setAutoContrast] = createSignal(true);
  const theme = createMemo(() =>
    createTheme({
      colors: { sunset, accent: virtualColor(accent) },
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
                <Button color={accent[scheme]}>{themeColoursNames.paletteIn(scheme)}</Button>
              </div>
            )}
          </For>
        </div>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeColoursSection, 170);
