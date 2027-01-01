import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { isRecord } from "#/src/box-mod.ts";
import { rendersSomething } from "#/src/renders-something.ts";

const indicators = new WeakSet<object>();

export function PlacedInEmptyState(props: { readonly children: JSX.Element }) {
  const drawn = children(() => props.children);
  const placed = () => {
    for (const node of drawn.toArray()) if (isRecord(node)) indicators.add(node);
    return drawn();
  };
  return <>{placed()}</>;
}

const isIndicator = (child: unknown) => isRecord(child) && indicators.has(child);

type Arranged = {
  readonly indicators: readonly JSX.Element[];
  readonly rest: readonly JSX.Element[];
};

export function arranged(children: readonly JSX.Element[]): Arranged {
  return {
    indicators: children.filter(isIndicator),
    rest: children.filter((child) => !isIndicator(child) && rendersSomething(child)),
  };
}
