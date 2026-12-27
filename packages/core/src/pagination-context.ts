import { type Accessor, createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { PaginationItem } from "#/src/pagination-props.ts";
import type { PressedEdge } from "#/src/pagination-pressed.ts";
import type { PagePosition, PaginationEdge } from "#/src/pagination-states.ts";

export const paginationParts = ["control", "dots", "items", "label"] as const;

export type PaginationPart = (typeof paginationParts)[number];

type PaginationContextValue = {
  readonly position: Accessor<PagePosition>;
  readonly range: Accessor<readonly PaginationItem[]>;
  readonly disabled: Accessor<boolean>;
  readonly itemProps: (page: number) => Readonly<Record<string, unknown>> | undefined;
  readonly goTo: (page: number) => void;
  readonly goToEdge: Readonly<Record<PaginationEdge, () => void>>;
  readonly pressed: PressedEdge;
  readonly element: () => HTMLElement | undefined;
  readonly carried: Carrier<PaginationPart>;
};

export const PaginationContext = createContext<PaginationContextValue | null>(null);

export function usePagination(part: string): PaginationContextValue {
  const context = useContext(PaginationContext);
  if (context === null) throw new Error(`${part} must be rendered inside Pagination.Root.`);
  return context;
}
