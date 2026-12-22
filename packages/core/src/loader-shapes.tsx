import type { JSX } from "@solidjs/web";
import { dynamicComponent } from "solid-js";
import type { BuiltInLoader, LoaderComponent } from "#/src/loader-types.ts";

const color = "var(--loader-color, currentColor)";

function Oval() {
  return (
    <>
      <circle cx="12" cy="12" r="9" stroke-width="3" stroke-opacity="0.25" />
      <path d="M12 3a9 9 0 0 1 9 9" stroke-width="3" stroke-linecap="round" />
    </>
  );
}

function Bars() {
  return (
    <>
      <rect x="0" y="0" width="6" height="30" rx="2" />
      <rect x="12" y="0" width="6" height="30" rx="2" />
      <rect x="24" y="0" width="6" height="30" rx="2" />
    </>
  );
}

function Dots() {
  return (
    <>
      <circle cx="4" cy="15" r="4" />
      <circle cx="15" cy="15" r="4" />
      <circle cx="26" cy="15" r="4" />
    </>
  );
}

const shapes: Readonly<
  Record<BuiltInLoader, { viewBox: string; outlined: boolean; Pieces: () => JSX.Element }>
> = {
  oval: { viewBox: "0 0 24 24", outlined: true, Pieces: Oval },
  bars: { viewBox: "0 0 30 30", outlined: false, Pieces: Bars },
  dots: { viewBox: "0 0 30 30", outlined: false, Pieces: Dots },
};

type LoaderShapeProps = {
  type: BuiltInLoader;
  /** The Loader's root carries the library's styles, so the drawing fills the root and takes its colour. */
  styled?: boolean;
  /** Read without `styled`, for a percentage alone: as a font size it would be a share of the text's size. */
  size?: string | number | null | undefined;
};

/** Without `styled` it takes its size from its own font size, since an SVG's `width` attribute cannot read a custom property. */
export function LoaderShape(props: LoaderShapeProps) {
  const shape = () => shapes[props.type];
  const extent = () => {
    if (props.styled) return "100%";
    return typeof props.size === "string" && props.size.includes("%") ? props.size : "1em";
  };
  const Pieces = dynamicComponent(() => shape().Pieces);
  return (
    <svg
      aria-hidden="true"
      viewBox={shape().viewBox}
      font-size={props.styled ? undefined : "var(--loader-size, var(--osechi-loader-size-md))"}
      width={extent()}
      height={extent()}
      fill={shape().outlined ? "none" : props.styled ? undefined : color}
      stroke={shape().outlined && !props.styled ? color : undefined}
      pointer-events="none"
    >
      <Pieces />
    </svg>
  );
}

export const defaultLoaders = {
  oval: () => <LoaderShape type="oval" />,
  bars: () => <LoaderShape type="bars" />,
  dots: () => <LoaderShape type="dots" />,
} as const satisfies Readonly<Record<BuiltInLoader, LoaderComponent>>;
