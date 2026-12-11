import type { JSX } from "@solidjs/web";

export type BuiltInLoader = "oval" | "bars" | "dots";

export type LoaderType = BuiltInLoader | (string & {});

export type LoaderComponent = () => JSX.Element;

export type LoadersRecord = Partial<Record<BuiltInLoader, LoaderComponent>> &
  Readonly<Record<string, LoaderComponent | undefined>>;
