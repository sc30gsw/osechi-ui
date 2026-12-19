import { Box, Button, createTheme, Group, OsechiProvider, TextInput } from "@osechi/core";
import {
  colourVariantsNames,
  colourVariantsSection,
  colourVariantsValues,
} from "#/src/sections/colour-variants-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const shadedTheme = createTheme({
  primaryShade: colourVariantsValues.primaryShade,
  defaultGradient: colourVariantsValues.defaultGradient,
});

export function ColourVariantsSection() {
  return (
    <Box
      component="section"
      id={colourVariantsValues.href.slice(1)}
      aria-label={colourVariantsSection}
    >
      <p>
        <a href={colourVariantsValues.href}>{colourVariantsNames.link}</a>: the white and gradient
        variants, orange beside yellow, autoContrast, and under a theme of primaryShade{" "}
        {colourVariantsValues.primaryShade} with its own defaultGradient.
      </p>
      <Group>
        <Button variant="white" color={colourVariantsValues.whiteColor}>
          {colourVariantsNames.white}
        </Button>
        <Button variant="gradient">{colourVariantsNames.defaultGradient}</Button>
        <Button variant="gradient" gradient={colourVariantsValues.gradient}>
          {colourVariantsNames.givenGradient}
        </Button>
        <Button color="orange">{colourVariantsNames.orange}</Button>
        <Button color="yellow">{colourVariantsNames.yellow}</Button>
        <Button color="yellow" autoContrast={false}>
          {colourVariantsNames.withoutAutoContrast}
        </Button>
      </Group>
      <Group id={colourVariantsValues.themedId}>
        <OsechiProvider
          theme={shadedTheme}
          cssVariablesSelector={`#${colourVariantsValues.themedId}`}
        >
          <Button>{colourVariantsNames.primaryShade}</Button>
          <Button color={colourVariantsValues.shadeReference}>
            {colourVariantsNames.shadeReference}
          </Button>
          <Button variant="gradient">{colourVariantsNames.themedGradient}</Button>
        </OsechiProvider>
      </Group>
      <Group>
        <TextInput aria-label={colourVariantsNames.field} />
        <TextInput aria-label={colourVariantsNames.disabledField} disabled />
      </Group>
    </Box>
  );
}

placeOnPage(ColourVariantsSection, 350);
