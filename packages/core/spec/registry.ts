/// <reference types="vite-plus/client" />

import { merged, tablesIn } from "#/spec/collected.ts";
import type { FunctionSpec, GapItem, LookSpec, OneOf } from "#/spec/format.ts";
import type { Section } from "#/spec/gaps.ts";

export type Slot<D> = OneOf<
  { readonly written: D; readonly completedBy?: GapItem } | { readonly writtenBy: GapItem }
>;

export type Registered = OneOf<
  | { readonly function: Slot<FunctionSpec>; readonly look: Slot<LookSpec> | "draws none" }
  | { readonly coveredBy: Section }
>;

export type Named<D> = readonly (readonly [section: string, document: D])[];

export type RegistryRows = Readonly<Partial<Record<Section, Registered>>>;

export interface Registry {}

export const registry: Readonly<Record<Section, Registered>> = merged(
  tablesIn<RegistryRows>(
    "packages/core/spec/registry",
    "Rows",
    import.meta.glob<Readonly<Record<string, RegistryRows>>>("./registry/*.ts", { eager: true }),
  ),
) as Partial<Registry> as Registry;

const sections: Named<Registered> = Object.entries(registry);

export const functionSpecs: Named<FunctionSpec> = sections.flatMap(([section, registered]) =>
  registered.function !== undefined && registered.function.written !== undefined
    ? [[section, registered.function.written] as const]
    : [],
);

export const lookSpecs: Named<LookSpec> = sections.flatMap(([section, registered]) =>
  typeof registered.look === "object" && registered.look.written !== undefined
    ? [[section, registered.look.written] as const]
    : [],
);
