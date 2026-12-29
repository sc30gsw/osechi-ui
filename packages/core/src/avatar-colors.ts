import type { ColorPropKey, ColorProps, OsechiColor } from "#/src/colors.ts";

export const variantsOfAvatar = [
  "filled",
  "light",
  "gradient",
  "outline",
  "transparent",
  "default",
  "white",
] as const;

type AvatarVariant = (typeof variantsOfAvatar)[number];

export type AvatarColorProps = ColorProps<AvatarVariant, "initials">;

const initialsColors = [
  "blue",
  "cyan",
  "grape",
  "green",
  "indigo",
  "lime",
  "orange",
  "pink",
  "red",
  "teal",
  "violet",
] as const satisfies readonly OsechiColor[];

function hashOf(text: string): number {
  let hash = 0;
  for (let at = 0; at < text.length; at += 1) {
    hash = (Math.imul(hash, 31) + text.charCodeAt(at)) | 0;
  }
  return Math.abs(hash);
}

function colorOfName(
  name: string | undefined,
  allowed: readonly string[] | undefined,
): string | undefined {
  const colors = allowed ?? initialsColors;
  return typeof name === "string" ? colors[hashOf(name) % colors.length] : undefined;
}

export function paintedAvatar(given: {
  readonly color?: string;
  readonly variant?: string;
  readonly autoContrast?: boolean;
  readonly gradient?: object;
  readonly name?: string;
  readonly allowedInitialsColors?: readonly string[];
}): Readonly<Partial<Record<ColorPropKey, unknown>>> {
  const { color, variant, autoContrast, gradient, name, allowedInitialsColors } = given;
  const picked = color === "initials" ? colorOfName(name, allowedInitialsColors) : color;
  if (!picked && !variant) return { color: "gray", variant: "filled", autoContrast: true };
  return { color: picked || "gray", variant, autoContrast, gradient };
}
