import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { compiledClass } from "#/src/part-sources.ts";
import { InlineIcon } from "#/src/inline-icon.tsx";

const styles = stylex.create({
  icon: {
    height: "1.125rem",
    width: "1.125rem",
  },
});

type IconProps = { readonly unstyled: boolean | undefined };

function LineIcon(props: IconProps & { readonly children: JSX.Element }) {
  return (
    <InlineIcon
      viewBox="0 0 24 24"
      width={18}
      height={18}
      class={props.unstyled ? undefined : compiledClass(styles.icon)}
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {props.children}
    </InlineIcon>
  );
}

export function RotateIcon(props: IconProps) {
  return (
    <LineIcon unstyled={props.unstyled}>
      <path d="M4 7v4h4" />
      <path d="M4.1 11A8 8 0 1 1 4.6 15" />
    </LineIcon>
  );
}

export function FlipHorizontalIcon(props: IconProps) {
  return (
    <LineIcon unstyled={props.unstyled}>
      <path d="M12 3V21" stroke-dasharray="2 3" />
      <path d="M4 12 9 7V17ZM20 12 15 7V17Z" fill="currentColor" stroke="none" />
    </LineIcon>
  );
}

export function FlipVerticalIcon(props: IconProps) {
  return (
    <LineIcon unstyled={props.unstyled}>
      <path d="M3 12H21" stroke-dasharray="2 3" />
      <path d="M12 4 7 9H17ZM12 20 7 15H17Z" fill="currentColor" stroke="none" />
    </LineIcon>
  );
}

export function ResetIcon(props: IconProps) {
  return (
    <LineIcon unstyled={props.unstyled}>
      <path d="M4 5v4h4M20 19v-4h-4" />
      <path d="M4.5 9A8.1 8.1 0 0 1 20 11M19.5 15A8.1 8.1 0 0 1 4 13" />
    </LineIcon>
  );
}
