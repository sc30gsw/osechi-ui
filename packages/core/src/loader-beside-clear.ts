import type { JSX } from "@solidjs/web";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import type { LoaderProps } from "#/src/Loader.tsx";

type LoadingField = Pick<
  InputFieldProps,
  "loaderProps" | "loading" | "loadingPosition" | "withAria"
> & { readonly "aria-busy"?: JSX.AriaAttributes["aria-busy"] };

type LoaderBesideClear = {
  readonly isDrawn: () => boolean;
  readonly loader: () => LoaderProps | undefined;
  readonly input: Pick<InputFieldProps, "loading">;
  readonly control: Pick<LoadingField, "aria-busy">;
};

/**
 * Keeps the clear button of a field while its loader is at the right. `Input` puts a loader in place of the whole right section, so the field takes the loader from it and draws it beside the button.
 * @param field The props of the field.
 * @param showsClear Whether the clear button is shown.
 * @returns The props of the loader to draw, whether it is drawn, and what to give to the `Input` and to its control.
 */
export function createLoaderBesideClear(
  field: LoadingField,
  showsClear: () => boolean,
): LoaderBesideClear {
  const isDrawn = () => field.loading === true && field.loadingPosition !== "left" && showsClear();
  return {
    isDrawn,
    loader: () =>
      isDrawn()
        ? {
            size: "calc(var(--input-height, var(--osechi-control-height-sm)) / 2)",
            ...field.loaderProps,
          }
        : undefined,
    input: {
      get loading() {
        return field.loading === true && !isDrawn();
      },
    },
    control: {
      get "aria-busy"() {
        return field["aria-busy"] ?? (isDrawn() && field.withAria !== false ? "true" : undefined);
      },
    },
  };
}
