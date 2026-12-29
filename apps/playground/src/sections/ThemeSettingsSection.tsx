import {
  Box,
  Button,
  createTheme,
  defaultTheme,
  Group,
  mergeThemes,
  OsechiProvider,
  px,
  SimpleGrid,
  Stack,
  Text,
  Title,
  useTheme,
} from "@osechi/core";
import { createSignal, For } from "solid-js";
import {
  themeSettingsBreakpoints,
  themeSettingsClasses,
  themeSettingsDisabledOpacity,
  themeSettingsDishes,
  themeSettingsFont,
  themeSettingsHeading,
  themeSettingsHero,
  themeSettingsId,
  themeSettingsNames,
  themeSettingsOwnSize,
  themeSettingsPalette,
  themeSettingsPrefix,
  themeSettingsScale,
  themeSettingsScope,
  themeSettingsSection,
  themeSettingsSwitches,
} from "#/src/sections/theme-settings-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

declare module "@osechi/core" {
  interface OsechiThemeOther {
    heroHeight: string;
  }
  interface OsechiPalettes {
    lacquer: true;
  }
  interface OsechiBreakpoints {
    banquet: true;
  }
}

type Setting = keyof typeof themeSettingsSwitches;

const settings = Object.keys(themeSettingsSwitches) as Setting[];

function isPartName(name: string): boolean {
  return name.startsWith("osechi-") || name.startsWith(`${themeSettingsPrefix}-`);
}

function ThemeReadout() {
  const theme = useTheme();
  const filled = () => mergeThemes(defaultTheme, theme());
  return (
    <output aria-label={themeSettingsNames.readout}>
      {`The hero is ${theme().other?.heroHeight} tall. The medium space of the page is ${px(filled().spacing.md)}px, and the library's large one is ${px(filled().spacing.lg)}px.`}
    </output>
  );
}

export function ThemeSettingsSection() {
  const [partNames, setPartNames] = createSignal("");
  let button: HTMLButtonElement | undefined;
  const readPartNames = () => {
    const parts = button === undefined ? [] : [button, ...button.querySelectorAll("[class]")];
    setPartNames(parts.flatMap((part) => [...part.classList].filter(isPartName)).join(" "));
  };
  const [on, setOn] = createSignal<readonly Setting[]>([]);
  const isOn = (setting: Setting) => on().includes(setting);
  const toggle = (setting: Setting) =>
    setOn((now) =>
      now.includes(setting) ? now.filter((each) => each !== setting) : [...now, setting],
    );
  const focusRing = () => {
    if (isOn("focusRingNever")) return "never";
    return isOn("focusRingAlways") ? "always" : undefined;
  };
  const theme = () =>
    createTheme({
      scale: isOn("scale") ? themeSettingsScale : undefined,
      breakpoints: isOn("breakpoints") ? themeSettingsBreakpoints : undefined,
      fontWeights: isOn("fontWeights") ? { regular: "300", medium: "800" } : undefined,
      cursorType: isOn("cursorType") ? "default" : "pointer",
      disabledOpacity: isOn("disabledOpacity") ? themeSettingsDisabledOpacity : undefined,
      fontSmoothing: isOn("fontSmoothing") ? true : undefined,
      colors: { lacquer: themeSettingsPalette },
      fontFamily: isOn("fontFamily") ? themeSettingsFont : undefined,
      spacing: isOn("ownSizes")
        ? { [themeSettingsOwnSize.name]: themeSettingsOwnSize.spacing }
        : {},
      fontSizes: isOn("ownSizes")
        ? { [themeSettingsOwnSize.name]: themeSettingsOwnSize.fontSize }
        : {},
      focusRing: focusRing(),
      focusClassName: isOn("focusClassName") ? themeSettingsClasses.focus : undefined,
      activeClassName: isOn("activeClassName") ? themeSettingsClasses.press : undefined,
      other: { heroHeight: isOn("other") ? themeSettingsHero.on : themeSettingsHero.off },
    });
  return (
    <section id={themeSettingsId} aria-label={themeSettingsSection}>
      <h2>
        <a href={themeSettingsHeading.href}>{themeSettingsHeading.link}</a>
      </h2>
      <Group>
        <For each={settings}>
          {(setting) => (
            <Button
              variant={isOn(setting) ? "filled" : "outline"}
              aria-pressed={isOn(setting) ? "true" : "false"}
              onClick={() => toggle(setting)}
            >
              {themeSettingsSwitches[setting]}
            </Button>
          )}
        </For>
      </Group>
      <OsechiProvider
        theme={theme()}
        cssVariablesSelector={`.${themeSettingsScope}`}
        classNamesPrefix={isOn("classNamesPrefix") ? themeSettingsPrefix : undefined}
        withStaticClasses={isOn("withStaticClasses") ? false : undefined}
      >
        <Stack class={themeSettingsScope} mt="md">
          <Box
            role="group"
            aria-label={themeSettingsNames.hero}
            bg="gray.1"
            style={(given) => ({ "min-height": given.other?.heroHeight })}
          >
            <Button ref={(element) => (button = element)}>{themeSettingsNames.button}</Button>
          </Box>
          <Text>{themeSettingsNames.text}</Text>
          <Title
            order={3}
            p={isOn("ownSizes") ? themeSettingsOwnSize.name : 0}
            fz={isOn("ownSizes") ? themeSettingsOwnSize.name : undefined}
          >
            {themeSettingsNames.heading}
          </Title>
          <SimpleGrid
            role="group"
            aria-label={themeSettingsNames.dishes}
            cols={{ base: 1, banquet: 2, md: 3 }}
          >
            <For each={themeSettingsDishes}>
              {(dish) => (
                <Box bg="gray.1" p="md">
                  {dish}
                </Box>
              )}
            </For>
          </SimpleGrid>
          <Button disabled>{themeSettingsNames.soldOut}</Button>
          <Button color="lacquer.11">{themeSettingsNames.shade}</Button>
          <Button onClick={readPartNames}>{themeSettingsNames.read}</Button>
          <output aria-label={themeSettingsNames.partNames}>{partNames()}</output>
          <ThemeReadout />
        </Stack>
      </OsechiProvider>
    </section>
  );
}

placeOnPage(ThemeSettingsSection, 346);
