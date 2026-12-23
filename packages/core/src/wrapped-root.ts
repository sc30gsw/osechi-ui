import { applyRef } from "@solidjs/web";
import { merge } from "solid-js";
import type { InputDivProps, InputFieldProps } from "#/src/input-field-props.ts";
import { joinedLook, type Look } from "#/src/joined-look.ts";
import { useTheme } from "#/src/theme-context.ts";

export function wrappedRoot(
  own: Look,
  props: Pick<InputFieldProps, "rootRef">,
  given: () => InputDivProps | undefined,
) {
  return merge(given, joinedLook(own, given, useTheme()), {
    ref: (element: HTMLDivElement) => {
      props.rootRef?.(element);
      const ref = given()?.ref;
      if (ref) applyRef(ref as (element: HTMLDivElement) => void, element);
    },
  });
}
