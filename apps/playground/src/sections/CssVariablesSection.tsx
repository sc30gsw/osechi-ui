import {
  Box,
  Button,
  createColorScheme,
  type OsechiColorScheme,
  type OsechiColorSchemeManager,
  type OsechiCssVariablesResolver,
  OsechiProvider,
} from "@osechi/core";
import { createSignal } from "solid-js";
import {
  cssVariablesGap,
  cssVariablesHeading,
  cssVariablesId,
  cssVariablesNames,
  cssVariablesSection,
  cssVariablesTones,
} from "#/src/sections/css-variables-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const resolver: OsechiCssVariablesResolver = () => ({
  variables: { "--resolved-gap": cssVariablesGap },
  light: { "--resolved-tone": cssVariablesTones.light, "--resolved-ink": "rgb(0, 0, 0)" },
  dark: { "--resolved-tone": cssVariablesTones.dark, "--resolved-ink": "rgb(255, 255, 255)" },
});

const painted = {
  "background-color": `var(--resolved-tone, ${cssVariablesTones.fallback})`,
  "padding-left": "var(--resolved-gap, 0px)",
  color: "var(--resolved-ink, rgb(0, 0, 0))",
};

function Switch() {
  const { colorScheme, toggleColorScheme } = createColorScheme();
  return (
    <>
      <Button onClick={toggleColorScheme}>{cssVariablesNames.switch}</Button>
      <p>
        {cssVariablesNames.scheme}:{" "}
        <output aria-label={cssVariablesNames.scheme}>{colorScheme()}</output>
      </p>
    </>
  );
}

export function CssVariablesSection() {
  const [held, setHeld] = createSignal<OsechiColorScheme>();
  const [given, setGiven] = createSignal(false);
  const manager: OsechiColorSchemeManager = {
    get: (defaultValue) => held() ?? defaultValue,
    set: setHeld,
    clear: () => setHeld(undefined),
    subscribe: () => undefined,
    unsubscribe: () => undefined,
  };
  let section: HTMLElement | undefined;
  return (
    <section
      id={cssVariablesId}
      aria-label={cssVariablesSection}
      ref={(node: HTMLElement) => (section = node)}
    >
      <h2>
        <a href={cssVariablesHeading.href}>{cssVariablesHeading.link}</a>
      </h2>
      <OsechiProvider
        colorSchemeManager={manager}
        getRootElement={() => section}
        cssVariablesSelector={`#${cssVariablesId}`}
        cssVariablesResolver={given() ? resolver : undefined}
      >
        <Button onClick={() => setGiven((now) => !now)}>
          {given() ? cssVariablesNames.withdraw : cssVariablesNames.give}
        </Button>
        <Switch />
        <Box aria-label={cssVariablesNames.own} style={painted}>
          {cssVariablesNames.own}
        </Box>
        <div data-osechi-color-scheme="dark">
          <Box aria-label={cssVariablesNames.island} style={painted}>
            {cssVariablesNames.island}
          </Box>
        </div>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(CssVariablesSection, 150);
