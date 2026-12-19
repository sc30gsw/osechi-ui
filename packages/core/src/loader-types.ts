import type { JSX } from "@solidjs/web";

/** @public */
export type BuiltInLoader = "oval" | "bars" | "dots";

/** @public */
export type LoaderType = BuiltInLoader | (string & {});

/** @public */
export type LoaderComponent = () => JSX.Element;

/** @public */
export type LoadersRecord = Partial<Record<BuiltInLoader, LoaderComponent>> &
  Readonly<Record<string, LoaderComponent | undefined>>;
