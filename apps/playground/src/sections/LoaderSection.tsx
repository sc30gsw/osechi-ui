import {
  Button,
  createTheme,
  Group,
  Loader,
  type LoaderRootProps,
  OsechiProvider,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { themeColoursValues } from "#/src/sections/theme-colours-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const shapes = ["oval", "bars", "dots", "text"] as const;
const text = { text: (root: LoaderRootProps) => <strong {...root}>Working on it</strong> };

const sunsetScope = "loader-sunset";
const sunsetTheme = createTheme({
  primaryShade: { light: 8, dark: 3 },
  colors: { sunset: themeColoursValues.sunset },
});

export function LoaderSection() {
  const [shown, setShown] = createSignal(0);
  const [plain, setPlain] = createSignal(false);
  const [atSunset, setAtSunset] = createSignal(false);
  const [dark, setDark] = createSignal(false);
  const [cancels, setCancels] = createSignal(0);
  return (
    <section id="loader" aria-label="Loader">
      <h2>Loader</h2>
      <Group gap="md">
        <Loader ref={refOf("Loader")} data-testid="loader-oval" />
        <Loader
          type="bars"
          color="teal"
          size="lg"
          data-testid="loader-bars"
          aria-label="Bars loader"
        />
        <Loader
          type="dots"
          color="orange"
          size="sm"
          data-testid="loader-dots"
          aria-label="Dots loader"
        />
      </Group>
      <Group gap="md" mt="md">
        <Button onClick={() => setShown((at) => (at + 1) % shapes.length)}>
          Show the next loader
        </Button>
        <Button onClick={() => setPlain((on) => !on)}>
          {plain() ? "Style the loader" : "Unstyle the loader"}
        </Button>
        <Loader
          type={shapes[shown()]}
          loaders={text}
          unstyled={plain()}
          size="xl"
          data-testid="loader-switched"
          aria-label="Switched loader"
        />
      </Group>
      <OsechiProvider theme={sunsetTheme} cssVariablesSelector={`.${sunsetScope}`}>
        <Group
          class={sunsetScope}
          data-osechi-color-scheme={dark() ? "dark" : "light"}
          bg="body"
          c="text"
          gap="md"
          mt="md"
          p="md"
        >
          <Button onClick={() => setAtSunset((on) => !on)}>
            {atSunset() ? "Drop the sunset colour" : "Paint the loader in the sunset colour"}
          </Button>
          <Button onClick={() => setDark((on) => !on)}>
            {dark() ? "Show it in the light scheme" : "Show it in the dark scheme"}
          </Button>
          <Loader
            color={atSunset() ? "sunset" : undefined}
            size="xl"
            data-testid="loader-sunset"
            aria-label="Sunset loader"
          />
        </Group>
      </OsechiProvider>
      <Group gap="md" mt="md">
        <Loader data-testid="loader-children" aria-label="Upload">
          <Button onClick={() => setCancels((count) => count + 1)}>
            Cancel the upload ({cancels()})
          </Button>
        </Loader>
      </Group>
    </section>
  );
}

placeOnPage(LoaderSection, 60);
