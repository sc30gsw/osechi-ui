import type { ClearSectionMode } from "#/src/field-right-section.tsx";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import type { LoaderProps } from "#/src/Loader.tsx";
import { remOf } from "#/src/scale.ts";

type LoadingField = Pick<
  InputFieldProps,
  "loaderProps" | "loading" | "loadingPosition" | "size"
> & {
  readonly clearSectionMode?: ClearSectionMode;
};

type LoaderBesideClear = {
  readonly loader: () => LoaderProps | undefined;
  readonly width: () => string | undefined;
  readonly input: Pick<InputFieldProps, "loadingPosition">;
};

const atNoSideOfInput = "beside-clear" as "right";

const pixelsForTheClearButton: Readonly<Record<string, number>> = {
  xs: 12,
  sm: 16,
  md: 22,
  lg: 28,
  xl: 38,
};

const gapBesideTheClearButton = 2;

export function widthBesideClear(size: InputFieldProps["size"]): string {
  const pixels = pixelsForTheClearButton[String(size ?? "sm")];
  const room =
    pixels === undefined
      ? `var(--input-height) + ${remOf(gapBesideTheClearButton)}`
      : remOf(pixels);
  return `calc(var(--input-height) + ${room})`;
}

/**
 * Keeps the clear button of a field while its loader is at the right.
 * @param field The props of the field.
 * @param showsClear Whether the clear button is shown.
 * @returns The props of the loader that the field draws beside the button, the width that holds both, and what to give to the `Input`, which then draws no loader of its own.
 */
export function createLoaderBesideClear(
  field: LoadingField,
  showsClear: () => boolean,
): LoaderBesideClear {
  const isBeside = () => field.loading === true && field.loadingPosition !== "left" && showsClear();
  return {
    loader: () =>
      isBeside()
        ? {
            size: "calc(var(--input-height, var(--osechi-control-height-sm)) / 2)",
            ...field.loaderProps,
          }
        : undefined,
    width: () =>
      isBeside() && field.clearSectionMode === "both" ? widthBesideClear(field.size) : undefined,
    input: {
      get loadingPosition() {
        return isBeside() ? atNoSideOfInput : field.loadingPosition;
      },
    },
  };
}
