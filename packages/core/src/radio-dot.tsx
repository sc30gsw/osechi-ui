import type { JSX } from "@solidjs/web";
import { dynamicComponent } from "solid-js";
import { RadioIcon } from "#/src/radio-icon.tsx";
import type { RadioIconComponent } from "#/src/radio-types.ts";

type RadioDotProps = { readonly icon: RadioIconComponent | null | undefined };

export function RadioDot(props: RadioDotProps): JSX.Element {
  const Icon = dynamicComponent(() => props.icon ?? RadioIcon);
  return <Icon width="100%" height="100%" />;
}
