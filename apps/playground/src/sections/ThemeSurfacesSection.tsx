import {
  Box,
  Card,
  Checkbox,
  Code,
  createTheme,
  Group,
  OsechiProvider,
  Pill,
  Progress,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import {
  themeSurfacesGiven,
  themeSurfacesId,
  themeSurfacesNames,
  themeSurfacesPanelId,
  themeSurfacesSchemes,
  themeSurfacesScope,
  themeSurfacesSwitches,
  themeSurfacesTokens,
} from "#/src/sections/theme-surfaces-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

function Recipe() {
  return (
    <Card>
      <Stack>
        <Text fw="medium">{themeSurfacesNames.title}</Text>
        <Group>
          <Code>{themeSurfacesNames.code}</Code>
          <Pill>{themeSurfacesNames.pill}</Pill>
        </Group>
        <Tabs defaultValue="recipe" variant="pills">
          <Tabs.List>
            <Tabs.Tab value="recipe">{themeSurfacesNames.recipe}</Tabs.Tab>
            <Tabs.Tab value="shop">{themeSurfacesNames.shop}</Tabs.Tab>
          </Tabs.List>
        </Tabs>
        <TextInput label={themeSurfacesNames.dish} success={themeSurfacesNames.success} />
        <Checkbox label={themeSurfacesNames.soak} />
        <Switch label={themeSurfacesNames.notify} />
        <Progress value={40} aria-label={themeSurfacesNames.progress} />
      </Stack>
    </Card>
  );
}

export function ThemeSurfacesSection() {
  const [surfaces, setSurfaces] = createSignal(false);
  const [tokens, setTokens] = createSignal(false);
  const theme = () => createTheme({ surfaces: surfaces() ? themeSurfacesGiven : undefined });
  return (
    <section id={themeSurfacesId} aria-label="Theme surfaces">
      <h2>Theme surfaces</h2>
      <Group>
        <button
          type="button"
          aria-pressed={surfaces() ? "true" : "false"}
          onClick={() => setSurfaces((on) => !on)}
        >
          {themeSurfacesSwitches.surfaces}
        </button>
        <button
          type="button"
          aria-pressed={tokens() ? "true" : "false"}
          onClick={() => setTokens((on) => !on)}
        >
          {themeSurfacesSwitches.tokens}
        </button>
      </Group>
      <OsechiProvider theme={theme()} cssVariablesSelector={`.${themeSurfacesScope}`}>
        <Group class={themeSurfacesScope} grow align="stretch" mt="md">
          <For each={themeSurfacesSchemes}>
            {(scheme) => (
              <Box
                data-osechi-color-scheme={scheme}
                data-testid={themeSurfacesPanelId(scheme)}
                bg="surface-page"
                c="var(--osechi-color-text)"
                p="md"
                style={tokens() ? themeSurfacesTokens : undefined}
              >
                <Recipe />
              </Box>
            )}
          </For>
        </Group>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeSurfacesSection, 347);
