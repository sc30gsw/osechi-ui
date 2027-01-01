# @osechi/colors-generator

Makes the ten shades that a theme's `colors` asks for out of one colour. It needs no Solid, so a script can call it too.

```ts
import { createTheme } from "@osechi/core";
import { generateColors } from "@osechi/colors-generator";

const theme = createTheme({
  colors: { brand: generateColors("#e11d48", { baseShade: 6 }) },
  primaryColor: "brand",
});

declare module "@osechi/core" {
  interface OsechiPalettes {
    brand: true;
  }
}
```

A solid part draws shade 6 by default. `baseShade: 6` puts your colour there, so a Button is drawn in it. Without `baseShade` the function picks the shade by how light the colour is for its hue, and `generateColorsMap` tells which one it took, for the theme's `primaryShade`.

`generateColorFormats` also writes the shades as hex, `rgb()` and `hsl()`. The package adds about 9 kB, compressed, to a page that calls it, so an app whose colour never changes can call it once and paste the ten colours into its theme.
