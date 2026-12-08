import type { ButtonProps } from "@osechi/core";

type Variant = NonNullable<ButtonProps["variant"]>;
type Size = NonNullable<ButtonProps["size"]>;

export const themeDefaultsSection = "Theme defaults";

export const themeDefaultsValues = {
  variant: "light",
  switchedVariant: "outline",
  size: "xs",
  rootClass: "outlined",
  ownVariant: "subtle",
  ownSize: "xl",
  linkSize: "lg",
  linkHref: "#theme-defaults",
} as const satisfies {
  variant: Variant;
  switchedVariant: Variant;
  size: Size;
  rootClass: string;
  ownVariant: Variant;
  ownSize: Size;
  linkSize: Size;
  linkHref: string;
};

export const themeDefaultsNames = {
  fromTheme: "Variant and size from the theme",
  ownProps: "Variant and size of its own",
  link: "Link from withProps",
  switchVariant: "Switch the theme's default variant",
  keptInput: "Text kept across a theme change",
};
