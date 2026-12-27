import type { JSX } from "@solidjs/web";
import { InlineIcon } from "#/src/inline-icon.tsx";

function LineIcon(props: { readonly children: JSX.Element }) {
  return (
    <InlineIcon
      viewBox="0 0 24 24"
      width="1.125rem"
      height="1.125rem"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      {props.children}
    </InlineIcon>
  );
}

export function RotateIcon() {
  return (
    <LineIcon>
      <path d="M4 4v5h5" />
      <path d="M4.6 9a8 8 0 1 1-.4 5" />
    </LineIcon>
  );
}

export function FlipHorizontalIcon() {
  return (
    <LineIcon>
      <path d="M12 3v2m0 4v2m0 4v2m0 4v0" />
      <path d="M8.5 6.5v11L3 17.5Z" fill="currentColor" />
      <path d="M15.5 6.5v11l5.5 0Z" />
    </LineIcon>
  );
}

export function FlipVerticalIcon() {
  return (
    <LineIcon>
      <path d="M3 12h2m4 0h2m4 0h2m4 0h0" />
      <path d="M6.5 8.500h11L17.5 3Z" fill="currentColor" />
      <path d="M6.5 15.500h11l0 5.500Z" />
    </LineIcon>
  );
}

export function ResetIcon() {
  return (
    <LineIcon>
      <path d="M20 5v5h-5" />
      <path d="M4 19v-5h5" />
      <path d="M19.5 10A8 8 0 0 0 5 8.2" />
      <path d="M4.5 14A8 8 0 0 0 19 15.8" />
    </LineIcon>
  );
}
