import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createContext, dynamicComponent, useContext } from "solid-js";
import type { BuiltInLoader, LoaderComponent, LoaderRootProps } from "#/src/loader-types.ts";
import { type CompiledPart, compiledClass } from "#/src/part-sources.ts";

const turn = stylex.keyframes({
  from: { transform: "rotate(0deg)" },
  to: { transform: "rotate(360deg)" },
});

const rise = stylex.keyframes({
  "0%": { opacity: 0, transform: "scale(0.6)" },
  "50%, 100%": { transform: "scale(1)" },
});

const shrink = stylex.keyframes({
  "0%, 100%": { opacity: 1, transform: "scale(1)" },
  "50%": { opacity: 0.5, transform: "scale(0.6)" },
});

const looks = stylex.create({
  oval: {
    animationDuration: "0.75s",
    animationIterationCount: "infinite",
    animationName: { default: turn, "@media (prefers-reduced-motion: reduce)": "none" },
    animationTimingFunction: "linear",
    maskImage: "conic-gradient(from 110deg, transparent 8%, #000 94%)",
  },
  bar: {
    animationDelay: { default: "0s", ":nth-child(1)": "-0.24s", ":nth-child(2)": "-0.12s" },
    animationDuration: "1.2s",
    animationIterationCount: "infinite",
    animationName: { default: rise, "@media (prefers-reduced-motion: reduce)": "none" },
    animationTimingFunction: "cubic-bezier(0, 0.5, 0.5, 1)",
    transformBox: "fill-box",
    transformOrigin: "center",
  },
  dot: {
    animationDelay: { default: "0s", ":nth-child(2)": "0.4s" },
    animationDuration: "0.8s",
    animationIterationCount: "infinite",
    animationName: { default: shrink, "@media (prefers-reduced-motion: reduce)": "none" },
    animationTimingFunction: "linear",
    transformBox: "fill-box",
    transformOrigin: "center",
  },
});

const color = "var(--loader-color, currentColor)";

function Oval() {
  return <path d="M16.5 19.794A9 9 0 1 1 21 12" stroke-width="3" stroke-linecap="round" />;
}

type PieceProps = { class: string | undefined };

function Bars(props: PieceProps) {
  return (
    <>
      <rect x="0" y="0" width="6" height="30" rx="2" class={props.class} />
      <rect x="12" y="0" width="6" height="30" rx="2" class={props.class} />
      <rect x="24" y="0" width="6" height="30" rx="2" class={props.class} />
    </>
  );
}

function Dots(props: PieceProps) {
  return (
    <>
      <circle cx="4" cy="15" r="4" class={props.class} />
      <circle cx="15" cy="15" r="4" class={props.class} />
      <circle cx="26" cy="15" r="4" class={props.class} />
    </>
  );
}

const shapes: Readonly<
  Record<
    BuiltInLoader,
    {
      viewBox: string;
      outlined: boolean;
      Pieces: (props: PieceProps) => JSX.Element;
      whole?: CompiledPart;
      piece?: CompiledPart;
    }
  >
> = {
  oval: { viewBox: "0 0 24 24", outlined: true, Pieces: Oval, whole: looks.oval },
  bars: { viewBox: "0 0 30 30", outlined: false, Pieces: Bars, piece: looks.bar },
  dots: { viewBox: "0 0 30 30", outlined: false, Pieces: Dots, piece: looks.dot },
};

export function isBuiltInLoader(type: string): type is BuiltInLoader {
  return Object.hasOwn(shapes, type);
}

const loaderSizeAsFontSize = "var(--loader-size, var(--osechi-loader-size-md))";
const oneFontSize = "1em";
const wholeRoot = "100%";

type LoaderDrawingSize = string | number | null | undefined;

export type LoaderDrawing = {
  readonly unstyled?: boolean | undefined;
  readonly size?: LoaderDrawingSize;
  readonly rootClass?: string;
};

export const LoaderDrawingContext = createContext<() => LoaderDrawing>(() => ({}));

function shareOfContainer(size: LoaderDrawingSize): string | undefined {
  return typeof size === "string" && size.includes("%") ? size : undefined;
}

function carriesTheRootClass(given: JSX.ClassValue, rootClass: string): boolean {
  if (Array.isArray(given)) return given.some((each) => carriesTheRootClass(each, rootClass));
  return typeof given === "string" && given.includes(rootClass);
}

type LoaderShapeProps = {
  readonly shape: BuiltInLoader;
  readonly root: Partial<LoaderRootProps>;
};

export function LoaderShape(props: LoaderShapeProps) {
  const drawing = useContext(LoaderDrawingContext);
  const sizedByRoot = () => {
    const { unstyled, rootClass } = drawing();
    return !unstyled && rootClass !== undefined && carriesTheRootClass(props.root.class, rootClass);
  };
  const shape = () => shapes[props.shape];
  const lookClass = (look: CompiledPart | undefined) =>
    drawing().unstyled || look === undefined ? undefined : compiledClass(look);
  const extent = () =>
    sizedByRoot() ? wholeRoot : (shareOfContainer(drawing().size) ?? oneFontSize);
  const Pieces = dynamicComponent(() => shape().Pieces);
  return (
    <span data-builtin={props.shape} {...props.root}>
      <svg
        aria-hidden="true"
        class={lookClass(shape().whole)}
        viewBox={shape().viewBox}
        font-size={sizedByRoot() ? undefined : loaderSizeAsFontSize}
        width={extent()}
        height={extent()}
        fill={shape().outlined ? "none" : sizedByRoot() ? undefined : color}
        stroke={shape().outlined && !sizedByRoot() ? color : undefined}
        pointer-events="none"
      >
        <Pieces class={lookClass(shape().piece)} />
      </svg>
    </span>
  );
}

function defaultLoader(shape: BuiltInLoader) {
  return (root: Partial<LoaderRootProps>) => <LoaderShape shape={shape} root={root} />;
}

export const defaultLoaders = {
  oval: defaultLoader("oval"),
  bars: defaultLoader("bars"),
  dots: defaultLoader("dots"),
} as const satisfies Readonly<Record<BuiltInLoader, LoaderComponent>>;
