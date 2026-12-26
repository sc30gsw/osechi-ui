import type { JSX } from "@solidjs/web";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { mergedStyle, type Style, styleOf } from "#/src/styles-api.ts";

export type Look = { readonly class: JSX.ClassValue; readonly style: Style | undefined };

export type GivenLook = {
  readonly [data: `data-${string}`]: string | number | boolean | undefined;
  readonly class?: JSX.ClassValue;
  readonly style?: unknown;
};

export function joinedLook(
  own: Look,
  given: () => GivenLook | undefined,
  theme: () => OsechiTheme,
): Look {
  return {
    get class() {
      return [own.class, given()?.class];
    },
    get style() {
      return mergedStyle([own.style, styleOf(given()?.style, theme())]);
    },
  };
}
