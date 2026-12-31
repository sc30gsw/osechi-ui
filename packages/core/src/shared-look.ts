import type { CompiledPart } from "#/src/part-sources.ts";

type Look = Readonly<Record<string, CompiledPart>>;

type Unshared<Shared extends Look> = {
  readonly [Part in keyof Shared]?: {
    readonly [Property in Exclude<keyof Shared[Part], "$$css">]?: never;
  };
};

export function withSharedLook<const Shared extends Look, const Own extends Look>(
  shared: Shared,
  own: Own & Unshared<Shared>,
): Own {
  return Object.fromEntries(
    Object.entries<CompiledPart>(own).map(([part, style]) => [part, { ...shared[part], ...style }]),
  ) as Own;
}
