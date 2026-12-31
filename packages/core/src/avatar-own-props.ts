import type { ComponentProps, JSX } from "@solidjs/web";
import type { variantsOfAvatar } from "#/src/avatar-colors.ts";
import type { AvatarSize } from "#/src/avatar-size.ts";
import type { avatarVariables } from "#/src/Avatar.variables.ts";
import type { Palette } from "#/src/color-table.ts";
import type { OsechiColor, OsechiGradient } from "#/src/colors.ts";
import type { VariableProp } from "#/src/style-props.ts";

export type AvatarOwnProps = {
  /** A palette, a palette's shade or any CSS colour, or `initials` for a colour that `name` gives. */
  color?: Palette | "initials" | (string & {});
  variant?: (typeof variantsOfAvatar)[number];
  /** The theme's `autoContrast` unless given. On, the text on a solid colour is the one that meets its contrast. `false` makes it the theme's white. With neither `color` nor `variant` it changes nothing. */
  autoContrast?: boolean;
  /** The `gradient` variant's colours and angle. */
  gradient?: OsechiGradient;
  /** The width and the height: `xs` to `xl`, `md` when unset, a number of pixels or any CSS length. */
  size?: VariableProp<typeof avatarVariables, "avatar-size", AvatarSize>;
  /** Fully round when unset, also under a theme's `defaultRadius`. */
  radius?: VariableProp<typeof avatarVariables, "avatar-radius">;
  /** The address of the picture. Without one, and once it fails to load, the placeholder shows. */
  src?: string | null;
  /** The `alt` of the picture, and the `title` of the placeholder. Unset, the `title` is `name`, and the picture takes the `alt` of `imageProps`. With neither, assistive technology skips the picture. */
  alt?: string;
  /** The props of the picture's `img`. Its `src` is ignored, and an `alt` of the Avatar wins over its own. */
  imageProps?: ComponentProps<"img">;
  /** Whose picture it is. The placeholder shows the initials, and with `color="initials"` its colour comes from the name too. */
  name?: string;
  /** The colours `color="initials"` picks from: each of the library's palettes but `dark`, `gray`, `monochrome` and `yellow` when unset. */
  allowedInitialsColors?: readonly OsechiColor[];
  /** What the placeholder shows in place of the initials of `name`. With neither, it shows an icon of a person. */
  children?: JSX.Element;
};
