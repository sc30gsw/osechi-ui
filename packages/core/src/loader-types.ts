import type { JSX } from "@solidjs/web";
import type { RootGiven } from "#/src/part-props.ts";

/** @public */
export type BuiltInLoader = "oval" | "bars" | "dots";

/** @public */
export type LoaderType = BuiltInLoader | (string & {});

/**
 * What `Loader` gives a loader component: every prop of the root, `class`, `style`, `role` and `aria-label` among them.
 *
 * @public
 */
export type LoaderRootProps = RootGiven;

/** @public */
export type LoaderComponent = (root: LoaderRootProps) => JSX.Element;

/** @public */
export type LoadersRecord = Partial<Record<BuiltInLoader, LoaderComponent>> &
  Readonly<Record<string, LoaderComponent | undefined>>;
