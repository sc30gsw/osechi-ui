import type { JSX } from "@solidjs/web";

export type BuiltInLoader = "oval" | "bars" | "dots";

export type LoaderType = BuiltInLoader | (string & {});

export type LoaderComponent = (props: JSX.HTMLAttributes<HTMLSpanElement>) => JSX.Element;

export type LoadersRecord = Partial<Record<BuiltInLoader, LoaderComponent>> &
  Readonly<Record<string, LoaderComponent | undefined>>;
