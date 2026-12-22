import type { JSX } from "@solidjs/web";
import type { BuiltInLoader, LoaderComponent } from "#/src/loader-types.ts";

const paint = "var(--loader-color, currentColor)";

/** Sized by its own font size, so that a Loader without the library's styles is no larger than a styled one. */
function Drawing(props: { viewBox: string; children: JSX.Element }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={props.viewBox}
      font-size="var(--loader-size, var(--osechi-loader-size-md))"
      width="1em"
      height="1em"
      fill="none"
      pointer-events="none"
    >
      {props.children}
    </svg>
  );
}

function Oval() {
  return (
    <Drawing viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" stroke={paint} stroke-width="3" stroke-opacity="0.25" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke={paint} stroke-width="3" stroke-linecap="round" />
    </Drawing>
  );
}

function Bars() {
  return (
    <Drawing viewBox="0 0 30 30">
      <rect x="0" y="0" width="6" height="30" rx="2" fill={paint} />
      <rect x="12" y="0" width="6" height="30" rx="2" fill={paint} />
      <rect x="24" y="0" width="6" height="30" rx="2" fill={paint} />
    </Drawing>
  );
}

function Dots() {
  return (
    <Drawing viewBox="0 0 30 30">
      <circle cx="4" cy="15" r="4" fill={paint} />
      <circle cx="15" cy="15" r="4" fill={paint} />
      <circle cx="26" cy="15" r="4" fill={paint} />
    </Drawing>
  );
}

export const defaultLoaders = {
  oval: Oval,
  bars: Bars,
  dots: Dots,
} as const satisfies Readonly<Record<BuiltInLoader, LoaderComponent>>;
