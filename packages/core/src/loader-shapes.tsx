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

function isBuiltInLoader(type: string): type is BuiltInLoader {
  return Object.hasOwn(shapes, type);
}

export const builtInLoaders = Object.keys(shapes).filter(isBuiltInLoader);

const loaderSizeAsFontSize = "var(--loader-size, var(--osechi-loader-size-md))";
const oneFontSize = "1em";
const wholeRoot = "100%";

type LoaderShapeProps = {
  type: BuiltInLoader;
  inStyledRoot?: boolean;
  size?: string | number | null | undefined;
};

function shareOfContainer(size: LoaderShapeProps["size"]): string | undefined {
  return typeof size === "string" && size.includes("%") ? size : undefined;
}

export function LoaderShape(props: LoaderShapeProps) {
  const shape = () => shapes[props.type];
  const extent = () =>
    props.inStyledRoot ? wholeRoot : (shareOfContainer(props.size) ?? oneFontSize);
  const Pieces = dynamicComponent(() => shape().Pieces);
  return (
    <svg
      aria-hidden="true"
      viewBox={shape().viewBox}
      font-size={props.inStyledRoot ? undefined : loaderSizeAsFontSize}
      width={extent()}
      height={extent()}
      fill={shape().outlined ? "none" : props.inStyledRoot ? undefined : color}
      stroke={shape().outlined && !props.inStyledRoot ? color : undefined}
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
